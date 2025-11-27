# 🎯 WebRTC Signaling Server (Go)

> WebSocket Signaling Server สำหรับ WebRTC P2P
>
> สร้างโดย **Power Maximize** 💪

เซิร์ฟเวอร์ Go สำหรับเป็นตัวกลางในการ Negotiate การเชื่อมต่อ WebRTC แบบ Peer-to-Peer รองรับ `wss://` สำหรับ Production HTTPS

## 🛠️ พัฒนาบนเครื่องตัวเอง (Local)

### ติดตั้ง Dependencies

```bash
cd server
go mod download
```

### รันเซิร์ฟเวอร์

```bash
go run server.go
```

เซิร์ฟเวอร์จะรันที่: `http://localhost:8080`

## 🔌 Endpoints

- `GET /ws?roomId=xxx&clientId=yyy` - WebSocket สำหรับ Signaling
- `GET /health` - เช็คสุขภาพเซิร์ฟเวอร์

## 🚀 Deploy Production

**⚠️ สำคัญ**: Vercel **ไม่รองรับ** WebSocket! ต้อง deploy แยกไปที่ platform ที่รองรับ WebSocket

### วิธีที่ 1: Railway (แนะนำ - มี Free Tier)

1. Push โค้ดขึ้น GitHub
2. เข้า [Railway](https://railway.app) แล้วสร้าง Project ใหม่
3. เชื่อมต่อ GitHub repo
4. เลือก `server` directory เป็น Root path
5. Railway จะ detect Go แล้ว deploy ให้อัตโนมัติ
6. คัดลอก URL ที่ได้ (เช่น `https://webrtc-production.up.railway.app`)
7. อัปเดตไฟล์ `.env` ของ Frontend:
   ```
   NUXT_PUBLIC_SIGNALING_URL="wss://webrtc-production.up.railway.app/ws"
   ```

Railway ให้ HTTPS/WSS พร้อม Certificate ฟรี ไม่ต้องตั้งค่าเอง

### วิธีที่ 2: Render

1. Push โค้ดขึ้น GitHub
2. เข้า [Render](https://render.com) สร้าง Web Service ใหม่
3. เชื่อมต่อ GitHub repo
4. ตั้งค่า:
   - **Root Directory**: `server`
   - **Build Command**: `go build -o server`
   - **Start Command**: `./server`
5. คัดลอก URL (เช่น `https://webrtc.onrender.com`)
6. อัปเดตไฟล์ `.env` ของ Frontend:
   ```
   NUXT_PUBLIC_SIGNALING_URL="wss://webrtc.onrender.com/ws"
   ```

### วิธีที่ 3: Fly.io

```bash
# ติดตั้ง flyctl
curl -L https://fly.io/install.sh | sh

# Login
flyctl auth login

# สร้าง app (ใน server directory)
cd server
flyctl launch

# Deploy
flyctl deploy
```

คัดลอก URL แล้วอัปเดตไฟล์ `.env` ของ Frontend

### วิธีที่ 4: Docker (ใช้ได้กับทุก Platform ที่รองรับ Container)

Build แล้วรันด้วย Docker:

```bash
cd server
docker build -t webrtc-signaling .
docker run -p 8080:8080 webrtc-signaling
```

Deploy ไปที่:

- AWS ECS/Fargate
- Google Cloud Run
- DigitalOcean App Platform
- Azure Container Instances

## ⚙️ ตั้งค่า Environment

หลังจาก Deploy แล้ว อัปเดตไฟล์ `.env` ของ Nuxt Frontend:

**ไฟล์**: `.env`

```env
NUXT_PUBLIC_SIGNALING_URL="wss://your-deployed-server.com/ws"
```

เซิร์ฟเวอร์จะจัดการ WSS อัตโนมัติเมื่อ deploy บน platform ที่มี HTTPS (Railway, Render, Fly.io รองรับหมด)

## 🔒 ตั้งค่า CORS

เซิร์ฟเวอร์อนุญาตการเชื่อมต่อจาก:

- `https://lab-production-6581.up.railway.app` (Vercel deployment ของคุณ)
- `http://localhost:3000` (พัฒนาบนเครื่อง)

ถ้าอยากเพิ่ม Domain อื่น แก้ไขไฟล์ `server.go`:

```go
allowedOrigins := []string{
    "https://lab-production-6581.up.railway.app",
    "https://your-other-domain.com",
    "http://localhost:3000",
}
```

## 🧪 ทดสอบ WebSocket Connection

### ใช้ wscat

```bash
npm i -g wscat
wscat -c "wss://your-server.com/ws?roomId=test&clientId=user1"
```

### ใช้ Browser Console

```js
const ws = new WebSocket("wss://your-server.com/ws?roomId=test&clientId=me");
ws.onopen = () => console.log("✅ เชื่อมต่อสำเร็จ");
ws.onmessage = (m) => console.log("📩 ข้อความ:", m.data);
ws.onerror = (e) => console.error("❌ Error:", e);
```

## 🔧 แก้ปัญหา

**WebSocket เชื่อมต่อไม่ได้**:

- เช็คว่าเซิร์ฟเวอร์รันอยู่: `curl https://your-server.com/health`
- เช็ค CORS: ดูว่า domain ของคุณอยู่ใน `allowedOrigins` หรือยัง
- เช็ค URL: ต้องเป็น `wss://` (ไม่ใช่ `ws://`) สำหรับเว็บไซต์ HTTPS

**เจอ "Mixed Content" errors**:

- Frontend บน HTTPS เชื่อมต่อกับ `wss://` เท่านั้น (ไม่ใช่ `ws://`)
- ตรวจสอบให้แน่ใจว่า Signaling Server URL ใช้ `wss://`

**ใช้งานได้บนเครื่อง แต่ Production ไม่ได้**:

- เช็ค Firewall ว่าอนุญาต WebSocket Connection หรือไม่
- ตรวจสอบว่า Platform รองรับ WebSockets (Vercel **ไม่รองรับ**)
- ทดสอบด้วย wscat ใน command line ก่อน

---

## 👨‍💻 ผู้พัฒนา

**Power Maximize (LINE ID: platongzz)** 💪

สร้างด้วย ❤️ เพื่อให้ WebRTC Signaling ทำงานได้เร็ว เสถียร และ Deploy ง่าย

- 🚀 รองรับ WSS/HTTPS
- 🔒 CORS Configuration
- 📊 Health Check Endpoint
- 🎯 Production-ready

ถ้ามีปัญหาหรือข้อสงสัย เปิด Issue ได้เลย!
