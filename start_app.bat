@echo off
cd /d "%~dp0"
title PulseCare Healthcare - Full Stack Launcher
color 0B

echo ======================================================================
echo          PULSECARE HEALTHCARE CLINIC MANAGEMENT SYSTEM
echo  Cinematic Landing Page + Multi-Provider Auth + Python ML Backend
echo ======================================================================
echo.

echo [*] Working Directory: %CD%
echo.

echo [1/3] Checking ML models...
if not exist "backend\saved_models\triage_urgency_pipeline.joblib" (
    echo     Models not detected. Training scikit-learn models...
    python backend\train_models.py
) else (
    echo     ML models verified in backend\saved_models\
)

echo.
echo [2/3] Launching Python FastAPI Machine Learning Backend on :8000...
start "PulseCare ML Backend (:8000)" cmd /k "python -m uvicorn backend.main:app --port 8000 --reload"

timeout /t 2 >nul

echo.
echo [3/3] Launching React Vite Frontend on :5173...
start "PulseCare Frontend (:5173)" cmd /k "npm.cmd run dev"

timeout /t 3 >nul

echo.
echo Opening browser to PulseCare Healthcare...
start http://localhost:5173/

echo.
echo ======================================================================
echo  All systems launched successfully!
echo.
echo  * Web App ^& Landing Page: http://localhost:5173/
echo  * Python ML Swagger Docs: http://localhost:8000/docs
echo.
echo  You can leave this window or close it. The servers run in their
echo  own respective command prompt windows.
echo ======================================================================
pause
