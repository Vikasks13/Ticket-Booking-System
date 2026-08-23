# System Design — Ticket Booking System

## 1. Concurrency Prevention Approach

Preventing race conditions and double bookings across simultaneous customer requests is enforced at the database transaction layer. Application-level locks or optimistic version checks in distributed environments are susceptible to race conditions under split-brain or multi-instance traffic. 

We utilize PostgreSQL **pessimistic row-level locking** via `SELECT ... FOR UPDATE` inside `SERIALIZABLE` transactions (`prisma.$transaction`).

```sql
BEGIN;
SELECT id, status, held_by_user_id, hold_expires_at 
FROM show_seats 
WHERE id IN ($1, $2, ...) AND show_id = $show_id 
FOR UPDATE;
```

When 20 concurrent requests attempt to reserve the same seat simultaneously:
1. The first transaction acquires exclusive row locks on the requested `show_seats` records.
2. Competing transactions attempting `FOR UPDATE` on those same row IDs block until the active transaction commits or aborts.
3. Once the first transaction verifies `status = 'AVAILABLE'` and updates the seat to `HELD` with an expiration timestamp and commits, subsequent blocked transactions wake up, read `status = 'HELD'`, and immediately throw a `409 Conflict` ("Seat X is currently held by another customer").
4. No two customers can ever obtain a hold or booking on the same seat.

---

## 2. Seat Hold & TTL Expiry Mechanism

When a customer selects seats, the system creates a hold with a configurable TTL (default 10 minutes).

### State Lifecycle
- **Status Transition:** `AVAILABLE` → `HELD` (`held_by_user_id = customer_id`, `hold_expires_at = NOW() + 10m`).
- **Hold Exclusivity:** The seat is instantly unavailable to all other customers.

### Dual-Layer Expiry Architecture
To ensure zero zombie holds without relying solely on client interaction, we implement a dual-layer strategy:
1. **Active Background Sweeper (`HoldExpiryWorker`):** A lightweight daemon runs every 5 seconds executing:
   ```sql
   SELECT id, show_id, category FROM show_seats
   WHERE status = 'HELD' AND hold_expires_at <= NOW()
   FOR UPDATE SKIP LOCKED;
   ```
   Expired holds are immediately released. If a waitlist queue exists for that show and category, the sweeper hands the seat directly to the waitlist engine; otherwise, it resets the seat to `AVAILABLE`.
2. **Lazy Read-Time Validation:** Every read query (`GET /api/shows/:id`) dynamically evaluates `hold_expires_at <= NOW()`, ensuring any transient lag in background sweeping never shows a stale hold to new viewers.
3. **Real-time Push Broadcast:** Every hold creation, release, and expiry emits a Socket.IO event to the room `show:{showId}`, updating the visual seat grid of all connected clients in real time without polling.

---

## 3. Waitlist Auto-Assignment Flow

When all seats in a specific category (e.g. VIP or Premium) are booked or held, customers can join a **FIFO (First-In, First-Out) waitlist queue** specifically for that `(show_id, category)` pair.

### Cancellation & Cascading Trigger
When a confirmed booking is cancelled via `POST /api/bookings/:id/cancel`:
1. The cancellation transaction sets booking `status = 'CANCELLED'` and refunds payment.
2. For each freed seat, the system queries the next customer in line:
   ```sql
   SELECT * FROM waitlist_entries 
   WHERE show_id = $show_id AND category = $category AND status = 'WAITING'
   ORDER BY priority ASC, created_at ASC 
   LIMIT 1 FOR UPDATE;
   ```
3. If a customer is found:
   - The seat transitions to `OFFERED` (`held_by_user_id = waitlist_user.id`, `hold_expires_at = NOW() + 15m`).
   - The waitlist entry transitions to `OFFERED` with a cryptographic `offer_token`.
   - A transactional email is dispatched with an exclusive magic link (`/waitlist-offer/{token}`).
4. If no customer is waiting in the queue, the seat safely resets to `AVAILABLE`.

---

## 4. Time-Limited Offer Handling

Waitlist offers carry a strict 15-minute acceptance window to prevent queue starvation.

### Unified Offer & Hold TTL Engine
The offer expiry mechanism reuses the same TTL sweeper infrastructure:
- When an offer reaches its 15-minute deadline without confirmation, the background sweeper marks the `WaitlistEntry` as `EXPIRED`.
- The sweeper immediately calls `handleSeatCancellation()` recursively for that seat, generating a new offer token and 15-minute window for the **next person in line** in the FIFO queue.
- This cascade repeats automatically until a customer accepts the offer or the waitlist queue is exhausted (at which point the seat reverts to `AVAILABLE` for public booking).
- When a customer claims their offer and pays, the seat status becomes `BOOKED`, the waitlist entry becomes `ACCEPTED`, and a QR code ticket is delivered.
