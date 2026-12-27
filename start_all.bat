@echo off
echo ========================================================
echo        Starting SmartFarm Full Application Suite
echo ========================================================

echo [1/4] Starting AI Crop Disease Detection Service (Port 5001)...
start "SmartFarm - AI Disease Detection (5001)" cmd /k "cd /d %~dp0AI && venv\Scripts\python.exe app.py"

echo [2/4] Starting ML Crop Recommendation Service (Port 8000)...
start "SmartFarm - ML Recommendation Service (8000)" cmd /k "cd /d %~dp0ML && .venv\Scripts\python.exe -m uvicorn app:app --port 8000"

echo [3/4] Starting Node.js Backend Server (Port 5000)...
start "SmartFarm - Node Backend (5000)" cmd /k "cd /d %~dp0Backend && npm start"

echo [4/4] Starting Vite React Frontend (Port 5173)...
start "SmartFarm - React Frontend (5173)" cmd /k "cd /d %~dp0Frontend && npm run dev"

echo.
echo ========================================================
echo All SmartFarm services are launched in separate terminals!
echo - Frontend:  http://localhost:5173
echo - Backend:   http://localhost:5000
echo - ML Agent:  http://localhost:8000
echo - AI Vision: http://localhost:5001
echo ========================================================
pause
