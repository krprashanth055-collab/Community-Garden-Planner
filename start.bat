@echo off
title Community Garden Planner - Setup & Start

echo ============================================
echo   Community Garden Planner - Launcher
echo ============================================
echo.

if not exist "server\.env" (
  copy "server\.env.example" "server\.env" >nul
  echo [INFO] Created server\.env from server\.env.example
  echo [ACTION REQUIRED] Please open server\.env and set your MONGO_URI, then run this script again.
  pause
  exit /b 1
)

if not exist "client\.env" (
  copy "client\.env.example" "client\.env" >nul
  echo [INFO] Created client\.env from client\.env.example
)

echo [1/4] Installing backend dependencies...
pushd server
call npm install
if errorlevel 1 (
  echo [ERROR] Backend npm install failed.
  popd
  pause
  exit /b 1
)
popd

echo [2/4] Installing frontend dependencies...
pushd client
call npm install
if errorlevel 1 (
  echo [ERROR] Frontend npm install failed.
  popd
  pause
  exit /b 1
)
popd

echo [3/4] Starting Backend API on http://localhost:5000 ...
start "Garden Planner - Backend" cmd /k "cd /d "%~dp0server" && npm run dev"

echo [4/4] Starting Frontend App on http://localhost:5173 ...
start "Garden Planner - Frontend" cmd /k "cd /d "%~dp0client" && npm run dev"

echo.
echo Both servers are starting in separate windows!
echo Open http://localhost:5173 in your browser.
pause
