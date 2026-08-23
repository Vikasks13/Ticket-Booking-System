# 🎟️ TicketMasterpiece — Full-Stack Ticket Booking System

A production-grade, highly concurrent **Ticket Booking System** for movies and concerts built with Node.js, Express, TypeScript, PostgreSQL, Prisma, Socket.IO, and React + Tailwind CSS.

Features **pessimistic row-level locking (`SELECT ... FOR UPDATE`)**, background **TTL hold expiry sweepers**, real-time **WebSocket seat map updates**, a **FIFO category waitlist auto-assignment engine**, and **instant QR code pass generation with email delivery**.

---

## 🌟 Key Architectural Highlights

1. **Concurrency-Safe Seat Holding (`SELECT ... FOR UPDATE`):**
   - Eliminates double bookings and race conditions across simultaneous parallel transactions.
   - Verified via an automated 20-client concurrent stress test (`npm run test:concurrency`).
2. **Dual-Layer TTL Expiry & Background Sweeper:**
   - Active 5-second background sweeper (`HoldExpiryWorker`) coupled with lazy read-time evaluation.
   - Automatically releases abandoned holds and broadcasts status updates via WebSockets.
3. **Category FIFO Waitlist with Cascading Auto-Assignment:**
   - When sold-out event bookings are cancelled, seats are automatically assigned to the next waiting customer.
   - Generates an exclusive 15-minute time-limited magic link dispatched via email.
   - If the offer expires without payment, the engine automatically cascades to the next person in line.
4. **Live Real-Time Visual Seat Map:**
   - Room-based Socket.IO subscriptions (`show:{showId}`).
   - Instant visual reflection of holds, bookings, and releases across all active browser sessions without polling.
5. **Dynamic QR Code Passes & Email Delivery:**
   - High-resolution Data URI QR codes containing verified booking payloads.
   - Pluggable transactional email service with HTML templates and an in-app simulated email drawer.
6. **Role-Based Access Control (RBAC):**
   - Three distinct roles: `CUSTOMER`, `ORGANISER`, and `ADMIN` secured by JWT access/refresh tokens.
   - 1-click fast demo profile switcher built into the UI for instant testing.

---

## 🛠️ Tech Stack & Justifications

| Layer | Technology | Justification |
|---|---|---|
| **Backend** | Node.js, Express, TypeScript | Lightweight, high-throughput I/O, clean MVC service-repository architecture |
| **Database** | PostgreSQL | Robust transactional isolation (`SERIALIZABLE`) and row-level locking (`SELECT ... FOR UPDATE`) |
| **ORM** | Prisma | Type-safe schema management, migrations, relations, and raw locking queries |
| **Cache / Sweeper** | Background Worker / Scheduler | Active interval sweeper executing transactional queries (`FOR UPDATE SKIP LOCKED`) |
| **Realtime** | Socket.IO (WebSockets) | Room-based subscriptions (`show:{showId}`) for instant bi-directional push updates |
| **Frontend** | React 18, Vite, Tailwind CSS, Lucide | Fast bundler, responsive dark-mode theater UI, modular component design |
| **QR Generation** | `qrcode` | High-res QR passes with error correction level 'H' |
| **Email Delivery** | Nodemailer / Mock Logger | SMTP delivery + local in-app drawer for inspecting tokens and magic links |

---

## 📊 Database Schema

```mermaid
erDiagram
    User ||--o{ Show : "organises"
    User ||--o{ Booking : "makes"
    User ||--o{ ShowSeat : "holds"
    User ||--o{ WaitlistEntry : "joins"
    
    Venue ||--o{ Seat : "contains"
    Venue ||--o{ Show : "hosts"
    
    Seat ||--o{ ShowSeat : "instantiates"
    Show ||--o{ ShowSeat : "has"
    Show ||--o{ Booking : "booked in"
    Show ||--o{ WaitlistEntry : "waitlisted for"
    
    Booking ||--o{ BookingSeat : "contains"
    Booking ||--o| Payment : "settled with"
    ShowSeat ||--o| BookingSeat : "mapped to"
    ShowSeat ||--o| WaitlistEntry : "offered to"
```

### Table Summary
- **`User`**: `id`, `email`, `passwordHash`, `name`, `role` (`CUSTOMER`, `ORGANISER`, `ADMIN`), `refreshToken`
- **`Venue`**: `id`, `name`, `address`, `city`, `totalRows`, `totalColumns`
- **`Seat`**: Physical venue seat template (`venueId`, `seatCode`, `category`, `xPos`, `yPos`)
- **`Show`**: Event instance (`venueId`, `organiserId`, `startTime`, `endTime`, `categoryPricing`, `status`)
- **`ShowSeat`**: Per-show seat state (`showId`, `seatId`, `seatCode`, `category`, `price`, `status`, `heldByUserId`, `holdExpiresAt`)
- **`Booking`**: `id`, `bookingReference` (e.g. `BKG-7X9K2M`), `userId`, `showId`, `status`, `totalAmount`, `qrCodeDataUrl`
- **`BookingSeat`**: Join table mapping bookings to confirmed show seats
- **`WaitlistEntry`**: Category FIFO queue (`showId`, `category`, `userId`, `status`, `offerExpiresAt`, `offerToken`, `priority`)
- **`Payment`**: Audit and refund tracking

---

## 🚀 Quickstart & Local Setup

### Prerequisites
- **Node.js** v18+ and **npm** v9+ installed.

### 1. Clone & Install Dependencies
```bash
# Navigate to backend and install
cd backend
npm install

# Navigate to frontend and install
cd ../frontend
npm install
```

### 2. Configure Environment Files
In `backend/.env`:
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# PostgreSQL Production / Local Connection URL:
DATABASE_URL="file:./dev.db" # Or postgresql://user:pass@localhost:5432/ticket_booking

JWT_ACCESS_SECRET=ticket_booking_super_secret_access_key_2026
JWT_REFRESH_SECRET=ticket_booking_super_secret_refresh_key_2026
SEAT_HOLD_TTL_MINUTES=10
WAITLIST_OFFER_TTL_MINUTES=15
SWEEPER_INTERVAL_SECONDS=5
USE_MOCK_EMAIL=true
```

### 3. Initialize Database & Seed Demo Data
```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
npm run db:seed
```

### 4. Run Backend & Frontend Servers
In Terminal 1 (Backend):
```bash
cd backend
npm run dev
# Starts API & Socket.IO server at http://localhost:5000
```

In Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
# Starts Vite React client at http://localhost:5173
```

Open `http://localhost:5173` in your browser.

---

## 🧪 Automated Verification & Stress Tests

Run the backend test suite verifying all critical features:

### 1. Concurrency Stress Test (20 Parallel Requests)
Simulates 20 parallel asynchronous requests hitting the exact same seat at the exact same millisecond:
```bash
cd backend
npm run test:concurrency
```
**Expected Result:** Exactly 1 hold succeeds (`200 OK`), 19 fail with `409 Conflict`, zero duplicate bookings.

### 2. Seat Hold TTL & Auto-Release Test
Holds a seat with a short TTL, waits for expiry, and asserts background worker sweeps and returns seat to `AVAILABLE`:
```bash
cd backend
npm run test:ttl
```

### 3. Waitlist Auto-Assignment & Offer Acceptance Test
Tests booking cancellation, automatic seat handover to the FIFO waitlist customer, 15-minute offer generation, and checkout completion:
```bash
cd backend
npm run test:waitlist
```

---

## 👥 Demo User Credentials

| Role | Email | Password | Permissions |
|---|---|---|---|
| **Customer** | `john.doe@gmail.com` | `customer123` | Browse shows, hold seats, checkout, cancel booking, join waitlists |
| **Customer 2** | `jane.smith@gmail.com` | `customer123` | Second customer for testing waitlist handover & concurrency |
| **Organiser** | `organiser@tickets.com` | `organiser123` | View revenue summaries, occupancy %, create new shows |
| **Admin** | `admin@tickets.com` | `admin123` | Manage venues, seat layout templates, global operations |

*(Use the 1-click **"Switch Role"** dropdown in the top-right navbar to instantly switch accounts without typing).*

---

## 📬 Viewing Outbound Emails & Magic Links

When `USE_MOCK_EMAIL=true`, all confirmation emails, QR pass attachments, and waitlist offer links are logged to the console and stored in an in-memory queue.
- Click the **"Emails Log"** button in the top navbar to open the slide-out drawer.
- Click any **"Open 15-Min Claim Link"** to directly test waitlist acceptance!

---

## ☁️ Deployment Guide

### Frontend (Vercel)
1. Import the `frontend` directory into Vercel.
2. Set Environment Variable: `VITE_API_URL=https://your-backend.onrender.com/api` and `VITE_SOCKET_URL=https://your-backend.onrender.com`.
3. Build command: `npm run build`, Output directory: `dist`.

### Backend (Render / Railway)
1. Deploy `backend` as a Node.js web service.
2. Attach a managed PostgreSQL database instance.
3. Configure environment variables (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `CLIENT_URL`).
4. Build command: `npm run build && npx prisma migrate deploy && npm run db:seed`.
5. Start command: `npm run start`.

---

## 📦 Packaging Deliverables

To create `ticket-booking-system.zip`:
```powershell
powershell -ExecutionPolicy Bypass -File ./scripts/package_zip.ps1
```
