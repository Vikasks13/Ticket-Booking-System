# API Reference — Ticket Booking System

Base URL: `http://localhost:5000/api`

All authenticated endpoints require standard Authorization header:
`Authorization: Bearer <JWT_ACCESS_TOKEN>`

---

## 1. Authentication (`/api/auth`)

### Register
- **Endpoint:** `POST /api/auth/register`
- **Body:**
  ```json
  {
    "email": "customer@example.com",
    "password": "password123",
    "name": "Alex Johnson",
    "role": "CUSTOMER" // "CUSTOMER" | "ORGANISER" | "ADMIN"
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "data": {
      "user": { "id": "uuid", "email": "...", "name": "...", "role": "CUSTOMER" },
      "accessToken": "jwt...",
      "refreshToken": "jwt..."
    }
  }
  ```

### Login
- **Endpoint:** `POST /api/auth/login`
- **Body:** `{ "email": "admin@tickets.com", "password": "admin123" }`
- **Response (200 OK):** User profile, `accessToken`, `refreshToken`.

### Current User Profile
- **Endpoint:** `GET /api/auth/me`
- **Auth:** Required

---

## 2. Venues & Seat Layouts (`/api/venues`)

### List Venues
- **Endpoint:** `GET /api/venues`
- **Auth:** Optional

### Create Venue Template
- **Endpoint:** `POST /api/venues`
- **Auth:** Admin only
- **Body:**
  ```json
  {
    "name": "Grand Arena Hall",
    "address": "123 Concert Blvd",
    "city": "New York",
    "totalRows": 8,
    "totalColumns": 12
  }
  ```

---

## 3. Shows & Seat Map (`/api/shows`)

### List Shows
- **Endpoint:** `GET /api/shows?search=...&type=MOVIE|CONCERT&date=YYYY-MM-DD`
- **Auth:** Public

### Get Show & Live Seat Map
- **Endpoint:** `GET /api/shows/:id`
- **Auth:** Optional (if authenticated, marks user's currently held seats)
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "data": {
      "id": "uuid",
      "title": "Oppenheimer IMAX",
      "categoryPricing": { "VIP": 35.0, "PREMIUM": 25.0, "STANDARD": 18.0 },
      "seats": [
        {
          "id": "seat-uuid",
          "seatCode": "A-1",
          "rowLabel": "A",
          "seatNumber": 1,
          "category": "VIP",
          "price": 35.0,
          "status": "AVAILABLE",
          "isHeldByMe": false,
          "holdExpiresAt": null
        }
      ]
    }
  }
  ```

### Create Show
- **Endpoint:** `POST /api/shows`
- **Auth:** Organiser / Admin
- **Body:**
  ```json
  {
    "title": "Coldplay World Tour",
    "description": "Live concert performance.",
    "type": "CONCERT",
    "venueId": "venue-uuid",
    "startTime": "2026-09-01T19:00:00.000Z",
    "endTime": "2026-09-01T22:30:00.000Z",
    "categoryPricing": { "VIP": 150.0, "PREMIUM": 95.0, "STANDARD": 60.0 }
  }
  ```

---

## 4. Seat Hold & Concurrency (`/api/shows/:showId/hold`)

### Hold Seats
- **Endpoint:** `POST /api/shows/:showId/hold`
- **Auth:** Customer / Authenticated
- **Body:**
  ```json
  {
    "seatIds": ["seat-uuid-1", "seat-uuid-2"],
    "ttlMinutes": 10
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Seats held successfully",
    "data": {
      "seats": [ ... ],
      "expiresAt": "2026-08-24T00:30:00.000Z",
      "ttlSeconds": 600
    }
  }
  ```
- **Conflict Response (409 Conflict):**
  ```json
  {
    "success": false,
    "message": "Seat A-1 is currently held by another customer"
  }
  ```

### Release Held Seats
- **Endpoint:** `POST /api/shows/:showId/release`
- **Body:** `{ "seatIds": ["seat-uuid-1"] }`

---

## 5. Bookings & Tickets (`/api/bookings`)

### Confirm Booking
- **Endpoint:** `POST /api/bookings/confirm`
- **Auth:** Customer / Authenticated
- **Body:**
  ```json
  {
    "seatIds": ["seat-uuid-1"],
    "offerToken": "optional-waitlist-token"
  }
  ```
- **Response (201 Created):** Returns booking ID, unique `bookingReference`, total amount, and base64 QR code ticket.

### Get My Bookings
- **Endpoint:** `GET /api/bookings/my`
- **Auth:** Customer

### Cancel Booking
- **Endpoint:** `POST /api/bookings/:id/cancel`
- **Auth:** Customer (booking owner) or Admin
- **Behavior:** Cancels booking, refunds payment, and immediately triggers FIFO waitlist auto-assignment.

---

## 6. Waitlist Queue (`/api/waitlist`)

### Join Waitlist
- **Endpoint:** `POST /api/shows/:showId/waitlist`
- **Auth:** Customer
- **Body:** `{ "category": "VIP" }`
- **Response (201 Created):** `{ "position": 1, "status": "WAITING" }`

### Claim Waitlist Offer
- **Endpoint:** `GET /api/waitlist/offer/:token`
- **Auth:** Public / Token validated
- **Response (200 OK):** Returns seat details, price, show info, and remaining offer seconds.

---

## 7. Analytics (`/api/analytics`)

### Organiser Summary
- **Endpoint:** `GET /api/analytics/organiser-summary`
- **Auth:** Organiser / Admin
- **Response (200 OK):** Total revenue, booked tickets, occupancy %, category breakdown, and cancellation metrics.
