@echo off
echo 🚀 Starting Nuxt LIFF WebRTC Project
echo ====================================
echo.

REM Check if Go is installed
where go >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ⚠️  Go is not installed. Please install Go 1.21+ to run the signaling server.
    echo    Download from: https://golang.org/dl/
    echo.
    echo 📝 You can still run the frontend with: npm run dev
    pause
    exit /b 1
)

for /f "delims=" %%i in ('go version') do set GO_VERSION=%%i
echo ✅ Go version: %GO_VERSION%
echo.

REM Start signaling server
echo 📡 Starting WebRTC signaling server...
cd server
start /B go run server.go
cd ..

echo ✅ Signaling server started
echo    WebSocket: ws://localhost:8080/ws
echo.

REM Wait a bit for server to start
timeout /t 2 /nobreak >nul

REM Start Nuxt dev server
echo 🎨 Starting Nuxt frontend...
start /B npm run dev

echo.
echo ====================================
echo ✨ All servers started!
echo ====================================
echo.
echo 📡 Signaling Server: http://localhost:8080
echo 🌐 Nuxt Frontend: http://localhost:3000
echo.
echo Press Ctrl+C to stop servers
echo.

REM Keep window open
pause
