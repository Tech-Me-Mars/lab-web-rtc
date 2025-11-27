# 🚀 Nuxt LIFF Labs

> โปรเจค Nuxt 4 + TypeScript ฉบับเต็มรูปแบบ
>
> สร้างโดย **Power Maximize** 💪

โปรเจคนี้รวมเอา LINE LIFF, WebRTC Video Call, และ Go WebSocket มาไว้ในที่เดียว:

- **LINE LIFF** - ล็อกอินผ่าน LINE, ดึงข้อมูลโปรไฟล์, QR Scanner, Multi-Tab
- **WebRTC** - โทรวิดีโอแบบ Peer-to-Peer ไม่ผ่านเซิร์ฟเวอร์
- **Go WebSocket** - Signaling Server สำหรับ Negotiate การเชื่อมต่อ WebRTC

## ✨ ฟีเจอร์เด็ด

### 🔐 LINE LIFF

- ✅ **Nuxt 4** พร้อม TypeScript แบบ Strict (เขียนโค้ดปลอดภัย)
- ✅ **Vue 3 Composition API** (เขียนสะอาด อ่านง่าย)
- ✅ **TailwindCSS** (ตกแต่งสวยๆ ไม่ต้องเขียน CSS เยอะ)
- ✅ **LIFF Client-only** (รองรับ SSR ไม่พัง)
- ✅ **LINE Login** ด้วย LIFF v2
- ✅ **ดึงโปรไฟล์** userId, displayName, รูป, อีเมล
- ✅ **LINE Deep Links** สำหรับแชท, เพิ่มเพื่อน
- ✅ **Auto-login** เมื่อเปิดใน browser ปกติ
- ✅ **ตรวจจับ LINE Browser** (แจ้งเตือนอัตโนมัติ)
- ✅ **QR Scanner** (liff.scanCodeV2) - เปิดกล้องใน LINE ได้!
- ✅ **Multi-Tab View** - เปิดหลายหน้าพร้อมกัน ย่อ-ขยายได้

### 📹 WebRTC Video Call

- ✅ **โทรวิดีโอ P2P** ไม่ผ่านเซิร์ฟเวอร์ (ประหยัด Bandwidth!)
- ✅ **ระบบห้อง** แชร์ลิงก์ชวนเพื่อนได้เลย
- ✅ **เปิดใน External Browser** จาก LINE app
- ✅ **ควบคุมกล้อง/ไมค์** เปิด-ปิดได้
- ✅ **Go WebSocket Signaling** (รวดเร็ว เสถียร)
- ✅ **STUN + TURN servers** (ทะลุ NAT ได้)
- ✅ **Connection State** แสดงสถานะเชื่อมต่อแบบ Real-time
- ✅ **Auto-retry** เมื่อค้าง (รอ 15 วิ รีเซ็ตอัตโนมัติ)

---

## 📦 ติดตั้งยังไง

### 1. โคลนโปรเจค

```bash
cd nuxt-liff-labs
```

### 2. ติดตั้ง Dependencies

```bash
npm install
```

### 3. ตั้งค่า Environment Variables

ก๊อปปี้ไฟล์ `.env.example` เป็น `.env`:

```bash
cp .env.example .env
```

แก้ไขไฟล์ `.env` ใส่ข้อมูล LINE LIFF ของคุณ:

```env
NUXT_PUBLIC_LIFF_ID="2008574964-l498Ap71"
NUXT_PUBLIC_LINE_CALL_ID="platongzz"
NUXT_PUBLIC_LINE_OFFICIAL_ID="@185hdkct"
NUXT_PUBLIC_SIGNALING_URL="wss://your-server.com/ws"
```

**วิธีหา LIFF ID:**

1. เข้า [LINE Developers Console](https://developers.line.biz/console/)
2. สร้าง Channel ใหม่ หรือใช้ของเดิม
3. ไปที่แท็บ **LIFF**
4. กด Add เพิ่ม LIFF app ใหม่
5. ใส่ Endpoint URL (เช่น `https://your-domain.com`)
6. ตั้ง Size เป็น **Full** (สำคัญ! ไม่งั้น Multi-Tab + QR Scanner ใช้ไม่ได้)
7. คัดลอก **LIFF ID** มาใช้

---

## 🚀 เริ่มใช้งาน

### วิธีที่ 1: สตาร์ททุกอย่างพร้อมกัน (แนะนำ)

**Windows:**

```bash
.\start.bat
```

**Linux/Mac:**

```bash
chmod +x start.sh
./start.sh
```

คำสั่งนี้จะรัน Go signaling server + Nuxt frontend พร้อมกัน

### วิธีที่ 2: สตาร์ทแยก (ถ้าอยากควบคุมเอง)

**Terminal 1 - Signaling Server:**

```bash
cd server
go mod download
go run server.go
```

**Terminal 2 - Nuxt Frontend:**

```bash
npm run dev
```

เปิด Browser แล้วไปที่ [http://localhost:3000](http://localhost:3000)

---

## 📂 Project Structure

```
nuxt-liff-labs/
├── server/                      # Go WebSocket signaling server
│   ├── server.go               # WebRTC signaling logic
│   ├── go.mod                  # Go dependencies
│   └── README.md               # Server documentation
├── plugins/
│   └── liff.client.ts          # LIFF client-side initialization
├── composables/
│   ├── useLiff.ts              # LIFF composable (login, logout, getProfile)
│   └── useWebRTC.ts            # WebRTC composable (RTCPeerConnection, streams)
├── components/
│   ├── LiffLoginButton.vue     # LINE login button
│   ├── LiffOpenExternal.vue    # External browser opener
│   ├── CallButtons.vue         # LINE deep-link buttons
│   └── VideoCallUI.vue         # Video call interface
├── pages/
│   ├── index.vue               # Home page
│   ├── liff.vue                # LIFF login page
│   ├── profile.vue             # User profile page
│   ├── video-call.vue          # Video call lobby
│   └── call/
│       └── [roomId].vue        # Video call room
├── .env                        # Environment variables
├── nuxt.config.ts              # Nuxt configuration
├── start.sh / start.bat        # Quick start scripts
└── WEBRTC_GUIDE.md             # WebRTC detailed guide
```

---

## 🔥 How It Works

### 1. **LIFF Initialization** (`plugins/liff.client.ts`)

- Dynamically imports `@line/liff` on client-side only
- Initializes LIFF with your LIFF ID
- Exposes `$liff` globally via Nuxt plugin

### 2. **LIFF Composable** (`composables/useLiff.ts`)

Provides methods:

- `isLoggedIn` - Check if user is logged in
- `login()` - Trigger LINE login
- `logout()` - Logout user
- `getProfile()` - Get user profile (userId, displayName, pictureUrl, email)
- `getIdToken()` - Get JWT ID token
- `ensureLogin()` - Auto-login if not logged in

### 3. **LIFF Login Page** (`pages/liff.vue`)

- Shows LIFF status (Ready, Logged In, LINE Client)
- Auto-login for external browsers
- Redirect to profile after login

### 4. **Profile Page** (`pages/profile.vue`)

- Display user profile (picture, name, userId, email)
- Show ID token
- LINE call buttons (voice/video/official)
- Logout button

### 5. **Call Buttons** (`components/CallButtons.vue`)

Three types of LINE calls:

1. **Voice Call**: `line://call/{LINE_ID}`
2. **Video Call**: `line://call/{LINE_ID}?video=1`
3. **Official Account**: `https://line.me/R/ti/p/@{OFFICIAL_ID}`

---

## 🎯 Usage Flow

### External Browser Flow:

1. User opens `/liff`
2. Not logged in → Auto-redirect to LINE login
3. User logs in → Redirect back to app
4. User lands on `/profile` with profile data

### LINE Browser Flow:

1. User opens `/liff` in LINE app
2. Already authenticated → No login needed
3. Click "View Profile" → Navigate to `/profile`

---

## 🌐 LINE Call Deep Links

The project demonstrates LINE call functionality via deep links:

### Voice Call

```
line://call/{LINE_ID}
```

### Video Call

```
line://call/{LINE_ID}?video=1
```

### Official Account Call

```
https://line.me/R/ti/p/@{OFFICIAL_ID}
```

**Note:** These deep links only open LINE's call history, they cannot initiate actual calls.  
**Solution:** This project includes WebRTC implementation for real video/voice calling.

---

## 🛠️ Build & Deploy

### Frontend (Nuxt) - Vercel

Your frontend is deployed at `https://lab-production-6581.up.railway.app/`

```bash
# Build for production
npm run build

# Preview production build
npm run preview

# Generate static site (optional)
npm run generate
```

Vercel will auto-deploy on git push. Ensure `.env` variables are set in Vercel dashboard.

### Backend (Go Signaling Server) - Railway/Render

**⚠️ Important**: Vercel does **NOT** support WebSocket servers. Deploy the Go server separately.

#### Recommended: Railway (Free Tier)

1. Push code to GitHub
2. Visit [Railway](https://railway.app) → New Project
3. Connect GitHub repo
4. Set root directory to `server`
5. Deploy (auto-detected)
6. Copy generated URL: `https://xxx.up.railway.app`
7. Update `.env`:
   ```
   NUXT_PUBLIC_SIGNALING_URL="wss://xxx.up.railway.app/ws"
   ```
8. Redeploy Vercel frontend

#### Alternative: Render

1. [Render](https://render.com) → New Web Service
2. Root Directory: `server`
3. Build Command: `go build -o server`
4. Start Command: `./server`
5. Copy URL and update frontend `.env`

See `server/README.md` for detailed deployment instructions.

---

## 📝 Environment Variables

| Variable                       | Description                 | Example                    |
| ------------------------------ | --------------------------- | -------------------------- |
| `NUXT_PUBLIC_LIFF_ID`          | LINE LIFF App ID            | `2008574964-l498Ap71`      |
| `NUXT_PUBLIC_LINE_CALL_ID`     | LINE ID for calls           | `platongzz`                |
| `NUXT_PUBLIC_LINE_OFFICIAL_ID` | Official Account ID         | `@185hdkct`                |
| `NUXT_PUBLIC_SIGNALING_URL`    | WebRTC signaling server URL | `wss://your-server.com/ws` |

**Local dev**: `ws://localhost:8080/ws`  
**Production**: `wss://your-deployed-server.com/ws` (must be `wss://` for HTTPS sites)

---

## 🎥 WebRTC Video Calling

### How It Works

1. **LIFF App Button** - User clicks "Start Video Call" in LIFF app
2. **External Browser** - LIFF opens the call in a regular browser (not LINE's browser)
3. **Room Creation** - A unique room ID is generated
4. **Signaling** - Go WebSocket server handles WebRTC offer/answer/ICE candidates
5. **P2P Connection** - Direct peer-to-peer video/audio stream via WebRTC
6. **Share Link** - Users share the room URL to invite others

### Requirements

- **Go 1.21+** for signaling server
- **HTTPS** in production (required for getUserMedia)
- **Modern browser** with WebRTC support

### Quick Test

1. Start both servers: `./start.sh` or `.\start.bat`
2. Open `http://localhost:3000`
3. Click "📹 WebRTC Video Call Demo"
4. Click "🎥 Start Video Call in Browser"
5. Allow camera/microphone permissions
6. Copy the room link
7. Open the link in another browser/tab
8. Both peers connect automatically!

For detailed WebRTC setup, see **[WEBRTC_GUIDE.md](./WEBRTC_GUIDE.md)**

---

## 🔐 LIFF Permissions

Your LIFF app needs these permissions (set in LINE Developers Console):

- ✅ `profile` - Get user profile
- ✅ `openid` - Get user ID token
- ✅ `email` (optional) - Get user email

---

## 🐛 Troubleshooting

### LIFF Issues

- **LIFF not initializing**: Check LIFF ID in `.env`, use HTTPS, check browser console
- **Login not working**: Verify LIFF endpoint URL matches deployment URL
- **Call buttons not working**: LINE deep links only open call history, use WebRTC instead
- **Camera/mic fails in LINE browser**: See `LINE_BROWSER_LIMITATIONS.md` - WebRTC NOT supported in LINE's internal browser, MUST use external browser

### WebRTC Issues

- **No camera/microphone**: Grant browser permissions, check device access
- **Connection fails**: Ensure signaling server is running on `ws://localhost:8080/ws`
- **Only one peer connects**: Share the exact room URL, check firewall/NAT
- **TURN server needed**: For production behind NAT, configure TURN in `useWebRTC.ts`
- **HMR port conflict**: Change `vite.server.hmr.port` in `nuxt.config.ts`

### Go Server Issues

- **Port 8080 in use**: Change port in `server/server.go` and `NUXT_PUBLIC_SIGNALING_URL`
- **WebSocket connection refused**: Check firewall, ensure server is running
- **CORS errors**: Update allowed origins in `server/server.go`

---

## 📚 Resources

### LINE Platform

- [LINE LIFF Documentation](https://developers.line.biz/en/docs/liff/)
- [LINE Developers Console](https://developers.line.biz/console/)

### Frameworks & Tools

- [Nuxt 4 Documentation](https://nuxt.com/docs)
- [Vue 3 Composition API](https://vuejs.org/guide/introduction.html)
- [TailwindCSS](https://tailwindcss.com/)

### WebRTC

- [WebRTC API (MDN)](https://developer.mozilla.org/en-US/docs/Web/API/WebRTC_API)
- [WebRTC Samples](https://webrtc.github.io/samples/)
- [Go WebSocket (Gorilla)](https://github.com/gorilla/websocket)

---

## 📄 License

MIT

---

## 👨‍💻 Tech Stack

- **Frontend**: Nuxt 4 + Vue 3 + TypeScript + TailwindCSS
- **LINE Integration**: LIFF SDK v2
- **Video Calling**: WebRTC (RTCPeerConnection API)
- **Backend**: Go 1.21+ + Gorilla WebSocket
- **Package Manager**: pnpm
- **Node**: 20.17.0

Built with ❤️ for production-ready video calling and LINE integration.

---

## 🎉 Quick Start Commands

```bash
# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your LIFF credentials
# Then start dev server
npm run dev
```

Visit `http://localhost:3000` and start testing! 🚀

---

## 👨‍💻 ผู้พัฒนา

**Power Maximize** 💪

สร้างด้วย ❤️ เพื่อให้ทุกคนใช้งาน LINE LIFF + WebRTC ได้ง่ายๆ

- 🌟 Production-ready code
- 🎯 Best practices
- 📚 Documentation ครบถ้วน
- 🚀 Deploy ง่าย ใช้ได้จริง

ถ้ามีปัญหาหรือข้อสงสัย เปิด Issue ได้เลย!
