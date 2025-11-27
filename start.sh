#!/bin/bash

echo "🚀 Starting Nuxt LIFF WebRTC Project"
echo "===================================="
echo ""

# Check if Go is installed
if ! command -v go &> /dev/null
then
    echo "⚠️  Go is not installed. Please install Go 1.21+ to run the signaling server."
    echo "   Download from: https://golang.org/dl/"
    echo ""
    echo "📝 You can still run the frontend with: npm run dev"
    exit 1
fi

echo "✅ Go version: $(go version)"
echo ""

# Start signaling server in background
echo "📡 Starting WebRTC signaling server..."
cd server
go mod download 2>&1 | grep -v "go: downloading" || true
go run server.go &
SERVER_PID=$!
cd ..

echo "✅ Signaling server started (PID: $SERVER_PID)"
echo "   WebSocket: ws://localhost:8080/ws"
echo ""

# Wait a bit for server to start
sleep 2

# Start Nuxt dev server
echo "🎨 Starting Nuxt frontend..."
npm run dev &
NUXT_PID=$!

echo ""
echo "===================================="
echo "✨ All servers started!"
echo "===================================="
echo ""
echo "📡 Signaling Server: http://localhost:8080"
echo "🌐 Nuxt Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all servers"
echo ""

# Wait for Ctrl+C
trap "echo ''; echo '🛑 Stopping servers...'; kill $SERVER_PID $NUXT_PID 2>/dev/null; echo '✅ Servers stopped'; exit 0" INT

# Keep script running
wait
