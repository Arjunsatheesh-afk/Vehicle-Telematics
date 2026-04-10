import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from xgboost import XGBClassifier
import matplotlib.pyplot as plt
import seaborn as sns
import warnings
warnings.filterwarnings('ignore')

# ─── 1. LOAD DATA ───────────────────────────────────────────
print("Loading dataset...")
df = pd.read_csv("test_motion_data.csv")
print(f"Dataset shape: {df.shape}")
print(f"Classes: {df['Class'].unique()}")
print(f"Class distribution:\n{df['Class'].value_counts()}")

# ─── 2. SLIDING WINDOW FEATURE EXTRACTION ───────────────────
print("\nExtracting features using sliding windows...")

WINDOW_SIZE = 50
STEP_SIZE = 25
sensor_cols = ['AccX', 'AccY', 'AccZ', 'GyroX', 'GyroY', 'GyroZ']

def extract_features(window):
    features = {}
    for col in sensor_cols:
        values = window[col].values
        features[f'{col}_mean']     = np.mean(values)
        features[f'{col}_std']      = np.std(values)
        features[f'{col}_max']      = np.max(values)
        features[f'{col}_min']      = np.min(values)
        features[f'{col}_range']    = np.max(values) - np.min(values)
        features[f'{col}_abs_mean'] = np.mean(np.abs(values))

    # Overall movement magnitude
    acc_magnitude = np.sqrt(
        window['AccX']**2 + window['AccY']**2 + window['AccZ']**2
    )
    features['acc_magnitude_mean'] = np.mean(acc_magnitude)
    features['acc_magnitude_max']  = np.max(acc_magnitude)
    features['acc_magnitude_std']  = np.std(acc_magnitude)

    gyro_magnitude = np.sqrt(
        window['GyroX']**2 + window['GyroY']**2 + window['GyroZ']**2
    )
    features['gyro_magnitude_mean'] = np.mean(gyro_magnitude)
    features['gyro_magnitude_max']  = np.max(gyro_magnitude)
    features['gyro_magnitude_std']  = np.std(gyro_magnitude)

    return features

# Build windowed dataset
windowed_data   = []
windowed_labels = []

for start in range(0, len(df) - WINDOW_SIZE, STEP_SIZE):
    window = df.iloc[start:start + WINDOW_SIZE]
    label  = window['Class'].mode()[0]
    feats  = extract_features(window)
    windowed_data.append(feats)
    windowed_labels.append(label)

feature_df = pd.DataFrame(windowed_data)
print(f"Windowed dataset shape: {feature_df.shape}")
print(f"Windows per class:\n{pd.Series(windowed_labels).value_counts()}")

# ─── 3. ENCODE LABELS ───────────────────────────────────────
le = LabelEncoder()
y_encoded = le.fit_transform(windowed_labels)
print(f"\nLabel mapping: {dict(zip(le.classes_, le.transform(le.classes_)))}")

# ─── 4. SPLIT DATA ──────────────────────────────────────────
X = feature_df
y = y_encoded

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)
print(f"\nTraining windows: {len(X_train)}")
print(f"Testing windows:  {len(X_test)}")

# ─── 5. TRAIN RANDOM FOREST ─────────────────────────────────
print("\n" + "="*50)
print("Training Random Forest...")
print("n_estimators=150, max_depth=10")

rf_model = RandomForestClassifier(
    n_estimators=150,
    random_state=42,
    max_depth=10,
    min_samples_split=5
)
rf_model.fit(X_train, y_train)
rf_pred     = rf_model.predict(X_test)
rf_accuracy = accuracy_score(y_test, rf_pred)
print(f"Random Forest Accuracy: {rf_accuracy * 100:.2f}%")
print("\nRandom Forest Classification Report:")
print(classification_report(y_test, rf_pred, target_names=le.classes_))

# ─── 6. TRAIN XGBOOST ───────────────────────────────────────
print("="*50)
print("Training XGBoost...")
print("n_estimators=150, max_depth=8")

xgb_model = XGBClassifier(
    n_estimators=150,
    random_state=42,
    max_depth=8,
    learning_rate=0.05,
    eval_metric='mlogloss',
    subsample=0.8,
    colsample_bytree=0.8
)
xgb_model.fit(X_train, y_train)
xgb_pred     = xgb_model.predict(X_test)
xgb_accuracy = accuracy_score(y_test, xgb_pred)
print(f"XGBoost Accuracy: {xgb_accuracy * 100:.2f}%")
print("\nXGBoost Classification Report:")
print(classification_report(y_test, xgb_pred, target_names=le.classes_))

# ─── 7. COMPARE ─────────────────────────────────────────────
print("="*50)
print("MODEL COMPARISON SUMMARY")
print(f"  Random Forest (n=150, depth=10) : {rf_accuracy  * 100:.2f}%")
print(f"  XGBoost       (n=150, depth=8)  : {xgb_accuracy * 100:.2f}%")

if rf_accuracy > xgb_accuracy:
    winner_name  = "RandomForest"
    winner_model = rf_model
    print("Winner: Random Forest")
elif xgb_accuracy > rf_accuracy:
    winner_name  = "XGBoost"
    winner_model = xgb_model
    print("Winner: XGBoost")
else:
    winner_name  = "XGBoost"
    winner_model = xgb_model
    print("Tie! Saving XGBoost as default winner (better precision)")

# ─── 8. CONFUSION MATRICES ──────────────────────────────────
fig, axes = plt.subplots(1, 2, figsize=(12, 5))

sns.heatmap(
    confusion_matrix(y_test, rf_pred),
    annot=True, fmt='d', cmap='Blues',
    xticklabels=le.classes_,
    yticklabels=le.classes_,
    ax=axes[0]
)
axes[0].set_title(f'Random Forest (n=150, depth=10)\nAccuracy: {rf_accuracy*100:.2f}%')
axes[0].set_ylabel('Actual')
axes[0].set_xlabel('Predicted')

sns.heatmap(
    confusion_matrix(y_test, xgb_pred),
    annot=True, fmt='d', cmap='Greens',
    xticklabels=le.classes_,
    yticklabels=le.classes_,
    ax=axes[1]
)
axes[1].set_title(f'XGBoost (n=150, depth=8)\nAccuracy: {xgb_accuracy*100:.2f}%')
axes[1].set_ylabel('Actual')
axes[1].set_xlabel('Predicted')

plt.tight_layout()
plt.savefig('model_comparison.png', dpi=150)
print("\nConfusion matrix saved as model_comparison.png")

# ─── 9. FEATURE IMPORTANCE ──────────────────────────────────
importances = pd.Series(
    rf_model.feature_importances_,
    index=feature_df.columns
).sort_values(ascending=False).head(15)

plt.figure(figsize=(10, 6))
importances.plot(kind='bar', color='steelblue')
plt.title('Top 15 Most Important Features (Random Forest)')
plt.tight_layout()
plt.savefig('feature_importance.png', dpi=150)
print("Feature importance saved as feature_importance.png")

# ─── 10. SAVE BEST MODEL ────────────────────────────────────
import pickle

with open('model.pkl', 'wb') as f:
    pickle.dump(winner_model, f)

with open('label_encoder.pkl', 'wb') as f:
    pickle.dump(le, f)

print(f"\nBest model ({winner_name}) saved as model.pkl")
print("Label encoder saved as label_encoder.pkl")
print("\nDone!")