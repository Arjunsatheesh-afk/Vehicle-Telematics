@echo off
title Vehicle Telematics - Startup
color 0A

echo ================================================
echo    VEHICLE TELEMATICS - STARTING ALL SERVERS
echo ================================================
echo.

echo [1/3] Starting Backend (FastAPI)...
start "Backend - FastAPI" cmd /k "cd /d %~dp0backend && venv\Scripts\activate && uvicorn main:app --reload --host 0.0.0.0 --port 8000"

timeout /t 3 /nobreak > nul

echo [2/3] Starting Frontend (React)...
start "Frontend - React" cmd /k "cd /d %~dp0frontend && npm run dev"

timeout /t 3 /nobreak > nul

echo [3/3] Starting Mobile (Expo)...
start "Mobile - Expo" cmd /k "cd /d %~dp0mobile && npx expo start --clear"

timeout /t 5 /nobreak > nul

echo.
echo ================================================
echo    ALL SERVERS STARTED!
echo ================================================
echo.
echo    Web Dashboard : http://localhost:5173
echo    Backend API   : http://localhost:8000
echo    Backend Docs  : http://localhost:8000/docs
echo.
echo    Admin Login:
echo    Username : admin
echo    Password : admin123
echo.
echo ================================================
echo.

start "" "http://localhost:5173/login"

echo Press any key to close this window...
pause > nul