from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import pickle
import numpy as np
from datetime import datetime

# ─── LOAD MODEL ─────────────────────────────────────────────
with open("model.pkl", "rb") as f:
    model = pickle.load(f)

with open("label_encoder.pkl", "rb") as f:
    le = pickle.load(f)

# ─── IN MEMORY STORE ────────────────────────────────────────
predictions_store = []
active_buses      = {}

# ─── USERS STORE ────────────────────────────────────────────
users = {
    "admin": {
        "username": "admin",
        "password": "admin123",
        "role":     "admin",
        "name":     "Admin User",
    }
}

# Driver and assistant accounts
drivers = {}

# ─── APP SETUP ──────────────────────────────────────────────
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── DATA MODELS ────────────────────────────────────────────
class SensorReading(BaseModel):
    AccX:  float
    AccY:  float
    AccZ:  float
    GyroX: float
    GyroY: float
    GyroZ: float

class SensorWindow(BaseModel):
    readings:  list[SensorReading]
    driver_id: str
    bus_id:    str

class LoginRequest(BaseModel):
    username: str
    password: str
    role:     str

class AddDriverRequest(BaseModel):
    driver_id: str
    name:      str
    bus_id:    str
    password:  str
    role:      str = "driver"

# ─── FEATURE EXTRACTION ─────────────────────────────────────
def extract_features(readings):
    data = {
        'AccX':  [r.AccX  for r in readings],
        'AccY':  [r.AccY  for r in readings],
        'AccZ':  [r.AccZ  for r in readings],
        'GyroX': [r.GyroX for r in readings],
        'GyroY': [r.GyroY for r in readings],
        'GyroZ': [r.GyroZ for r in readings],
    }

    features = []
    for col in ['AccX', 'AccY', 'AccZ', 'GyroX', 'GyroY', 'GyroZ']:
        values = np.array(data[col])
        features.extend([
            np.mean(values),
            np.std(values),
            np.max(values),
            np.min(values),
            np.max(values) - np.min(values),
            np.mean(np.abs(values)),
        ])

    acc_mag = np.sqrt(
        np.array(data['AccX'])**2 +
        np.array(data['AccY'])**2 +
        np.array(data['AccZ'])**2
    )
    features.extend([np.mean(acc_mag), np.max(acc_mag), np.std(acc_mag)])

    gyro_mag = np.sqrt(
        np.array(data['GyroX'])**2 +
        np.array(data['GyroY'])**2 +
        np.array(data['GyroZ'])**2
    )
    features.extend([np.mean(gyro_mag), np.max(gyro_mag), np.std(gyro_mag)])

    return np.array(features).reshape(1, -1)

# ─── AUTH ROUTES ────────────────────────────────────────────
@app.post("/login")
def login(req: LoginRequest):
    # Admin login
    if req.role == "admin":
        if req.username == "admin" and req.password == "admin123":
            return {
                "success": True,
                "role":    "admin",
                "name":    "Admin User",
                "message": "Login successful"
            }
        raise HTTPException(status_code=401, detail="Invalid admin credentials")

    # Driver or Assistant login
    if req.username in drivers:
        driver = drivers[req.username]
        if driver["password"] == req.password and driver["role"] == req.role:
            return {
                "success":   True,
                "role":      driver["role"],
                "name":      driver["name"],
                "driver_id": driver["driver_id"],
                "bus_id":    driver.get("bus_id", ""),
                "message":   "Login successful"
            }
    raise HTTPException(status_code=401, detail="Invalid credentials")

# ─── DRIVER MANAGEMENT ROUTES ───────────────────────────────
@app.post("/add-driver")
def add_driver(req: AddDriverRequest):
    if req.driver_id in drivers:
        raise HTTPException(status_code=400, detail="Driver ID already exists")

    drivers[req.driver_id] = {
        "driver_id": req.driver_id,
        "name":      req.name,
        "bus_id":    req.bus_id,
        "password":  req.password,
        "role":      req.role,
        "added_at":  datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    return {"success": True, "message": f"{req.role} {req.name} added successfully"}

@app.get("/drivers")
def get_drivers():
    return {"drivers": list(drivers.values())}

@app.delete("/drivers/{driver_id}")
def delete_driver(driver_id: str):
    if driver_id not in drivers:
        raise HTTPException(status_code=404, detail="Driver not found")
    del drivers[driver_id]
    return {"success": True, "message": "Driver removed successfully"}

# ─── PREDICT ROUTE ──────────────────────────────────────────
@app.get("/")
def root():
    return {"message": "Vehicle Telematics API is running"}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/predict")
def predict(window: SensorWindow):
    if len(window.readings) < 50:
        return {
            "status":     "collecting",
            "message":    f"Collecting data... {len(window.readings)}/50",
            "prediction": None,
            "alert":      False
        }

    last_50    = window.readings[-50:]
    features   = extract_features(last_50)
    prediction = model.predict(features)[0]
    label      = le.inverse_transform([prediction])[0]
    confidence = float(np.max(model.predict_proba(features)))

    alert         = label == "AGGRESSIVE"
    alert_message = ""
    if label == "AGGRESSIVE":
        alert_message = "ALERT: Aggressive driving detected!"
    elif label == "SLOW":
        alert_message = "Warning: Vehicle moving very slowly"
    else:
        alert_message = "Normal driving"

    record = {
        "id":            len(predictions_store) + 1,
        "driver_id":     window.driver_id,
        "bus_id":        window.bus_id,
        "prediction":    label,
        "confidence":    round(confidence * 100, 2),
        "alert":         alert,
        "alert_message": alert_message,
        "timestamp":     datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    }
    predictions_store.append(record)

    if len(predictions_store) > 100:
        predictions_store.pop(0)

    active_buses[window.bus_id] = {
        "bus_id":        window.bus_id,
        "driver_id":     window.driver_id,
        "prediction":    label,
        "confidence":    round(confidence * 100, 2),
        "alert":         alert,
        "alert_message": alert_message,
        "last_updated":  datetime.now().strftime("%H:%M:%S"),
    }

    return record

# ─── DASHBOARD ROUTES ───────────────────────────────────────
@app.get("/dashboard")
def dashboard():
    total      = len(predictions_store)
    aggressive = sum(1 for p in predictions_store if p["prediction"] == "AGGRESSIVE")
    normal     = sum(1 for p in predictions_store if p["prediction"] == "NORMAL")
    slow       = sum(1 for p in predictions_store if p["prediction"] == "SLOW")
    alerts     = sum(1 for p in predictions_store if p["alert"])

    return {
        "summary": {
            "total_predictions": total,
            "aggressive":        aggressive,
            "normal":            normal,
            "slow":              slow,
            "total_alerts":      alerts,
        },
        "active_buses":       list(active_buses.values()),
        "recent_predictions": list(reversed(predictions_store[-20:])),
    }

@app.get("/alerts")
def get_alerts():
    alerts = [p for p in predictions_store if p["alert"]]
    return {"alerts": list(reversed(alerts))}