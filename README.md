# Meeting Rooms — Multi-Organisation Booking Application

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) meeting room booking system with strict multi-tenant organisation isolation, JWT authentication, IST-aware slot validation, atomic concurrency protection, and admin utilisation reporting.

---

## Features

- **Strict multi-organisation isolation:** Acme and Birch share the same application while keeping rooms, bookings, and reports completely isolated. Acme's **Ganga** and Birch's **Ganga** are distinct rooms.
- **No self-signup:** All organisations, users, and rooms are provisioned via an idempotent database seed script.
- **Role-based access control:** `admin` and `member` roles enforced on every API route using the database user record (never trusting client-supplied `organisationId` or `role`).
- **Concurrency-safe bookings:** Enforced at the database level via a MongoDB **unique compound partial index** on `{ roomId, date, hour }` where `status === 'active'`. Cancelled slots become re-bookable while preserving historical records.
- **Safe concurrent cancellations:** Atomic conditional `findOneAndUpdate` ensures simultaneous cancellation requests cannot both succeed.
- **IST-aware validation (`Asia/Kolkata`):** Slots run from `09:00–10:00` (hour `9`) through `17:00–18:00` (hour `17`). Slots that have already started cannot be booked regardless of the server's local timezone.
- **Admin usage reports:** MongoDB aggregation pipeline returning active bookings and utilisation percentage rounded to 1 decimal place, including rooms with zero bookings, sorted by `bookedSlots` descending.
- **Modern responsive UI:** SaaS dashboard layout built with React, Vite, Tailwind CSS, `lucide-react`, Axios interceptors (auto-logout on 401), toast notifications, and confirmation dialogs.
- **Background booking confirmation (bonus):** Non-blocking async confirmation logger with retry semantics.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 6, React Router 6, Tailwind CSS 3, Axios, `lucide-react` |
| Backend | Node.js, Express 4, Helmet, CORS, dotenv |
| Database | MongoDB 6+, Mongoose 8 |
| Security | JWT (`jsonwebtoken`), `bcryptjs` |

---

## Project Structure

```text
meetingroom/
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── components/      # Reusable UI & modal components (BookingGrid, BookingModal, etc.)
│   │   ├── context/         # AuthContext, ToastContext
│   │   ├── layouts/         # DashboardLayout (responsive sidebar)
│   │   ├── pages/           # LoginPage, DayBookingsPage, UsageReportPage
│   │   ├── services/        # Axios client & API service modules
│   │   ├── utils/           # IST-aware date/slot helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── server/                  # Express + Mongoose backend
│   ├── config/              # env.js, db.js
│   ├── controllers/         # Thin HTTP controllers
│   ├── middleware/          # auth.js, authorize.js, errorHandler.js
│   ├── models/              # Organisation, User, Room, Booking
│   ├── routes/              # authRoutes, roomRoutes, bookingRoutes, reportRoutes
│   ├── scripts/seed.js      # Idempotent seed script
│   ├── services/            # Business logic & MongoDB aggregation
│   ├── tests/               # Automated integration & concurrency test suite
│   ├── utils/               # errors.js, istTime.js, validators.js
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
├── .env.example
├── .gitignore
└── README.md
```

---

## Prerequisites

- Node.js 18+ (tested on Node v24)
- npm 9+
- MongoDB 6+ running locally or reachable via connection URI

---

## Setup & Installation

### 1. Install dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 2. Configure environment variables

Copy the example files and fill in your values:

**Backend (`server/.env`):**

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/meeting_room_booking
JWT_SECRET=<your-strong-random-secret>
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
```

Generate a strong `JWT_SECRET` locally with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

**Frontend (`client/.env`):**

```env
VITE_API_URL=http://localhost:5000/api
```

> Do not commit real `.env` files to Git. They are excluded via `.gitignore`.

### 3. Seed the database

The seed script is idempotent — running it multiple times creates no duplicates and ensures all MongoDB indexes (including the partial unique index) are created.

```bash
cd server
npm run seed
```

### 4. Start the backend

```bash
cd server
npm run dev     # development (auto-restart with node --watch)
# or
npm start       # production
```

API runs at `http://localhost:5000`.

### 5. Start the frontend

```bash
cd client
npm run dev
```

Frontend runs at `http://localhost:5173`.

To build for production:

```bash
cd client
npm run build
```

---

## Seeded Accounts

All seeded users share the initial password: **`Test@1234`** (stored as a bcrypt hash).

| Organisation | Name | Email | Role | Rooms |
| --- | --- | --- | --- | --- |
| Acme | Acme Admin | `admin@acme.test` | `admin` | Ganga, Yamuna |
| Acme | Asha | `asha@acme.test` | `member` | Ganga, Yamuna |
| Acme | Ravi | `ravi@acme.test` | `member` | Ganga, Yamuna |
| Birch | Birch Admin | `admin@birch.test` | `admin` | Ganga, Kaveri |
| Birch | Meera | `meera@birch.test` | `member` | Ganga, Kaveri |

---

## API Reference

All errors follow the consistent structure:

```json
{ "error": { "message": "This slot is already booked" } }
```

Protected routes require `Authorization: Bearer <token>`.

### 1. Login
- **POST** `/api/auth/login` (public)
- Body: `{ "email": "asha@acme.test", "password": "Test@1234" }`
- `200`: Returns `{ token, user: { id, name, email, role, organisationId, organisation: { id, name, slug } } }`
- `401`: Invalid credentials

### 2. Get Rooms
- **GET** `/api/rooms` (`admin`, `member`)
- `200`: Array of rooms belonging to the authenticated user's organisation

### 3. Get Bookings by Date
- **GET** `/api/bookings?date=YYYY-MM-DD` (optional `&status=active|cancelled`, defaults to `active`) (`admin`, `member`)
- `200`: Array of bookings for that date inside the authenticated organisation, including `roomId`, `roomName`, `title`, `date`, `hour`, `status`, and `bookedBy { id, name, email }`.
- When `status=cancelled`: admins receive all cancelled bookings in their organisation, members receive only their own cancelled bookings, with `cancelledAt` and `cancelledByUser { id, name, email }`.
- `400`: Missing/invalid date or invalid `status` filter

### 4. Create Booking
- **POST** `/api/bookings` (`admin`, `member`)
- Body: `{ "roomId": "...", "date": "2027-01-15", "hour": 10, "title": "Sprint planning" }`
- `201`: Created booking object
- `400`: Invalid fields or slot has already started (IST)
- `404`: Room does not exist in user's organisation
- `409`: Slot is already booked

### 5. Cancel Booking
- **PATCH** `/api/bookings/:id/cancel` (`admin`, `member`)
- Members can cancel only their own bookings; admins can cancel any booking in their organisation
- `200`: Updated booking object (`status: "cancelled"`, `cancelledAt`, `cancelledBy`)
- `400`: Invalid booking ID
- `403`: Member attempting to cancel another member's booking
- `404`: Booking does not exist in user's organisation
- `409`: Booking is already cancelled

### 6. Usage Report
- **GET** `/api/reports/usage?from=YYYY-MM-DD&to=YYYY-MM-DD` (`admin` only)
- `200`: Array sorted by `bookedSlots` descending:
  ```json
  [
    { "roomId": "...", "roomName": "Ganga", "bookedSlots": 3, "utilisation": 33.3 },
    { "roomId": "...", "roomName": "Yamuna", "bookedSlots": 0, "utilisation": 0 }
  ]
  ```
- `400`: Invalid date format or `from > to`
- `403`: Requested by a `member`

---

## Automated Tests

An integration and concurrency test suite verifies seeding idempotency, the MongoDB partial unique index, JWT auth, tenant isolation, RBAC, IST slot-start checks, re-booking after cancellation, 10-way concurrent booking races, concurrent cancellations, and MongoDB usage report aggregations against an isolated test database (`meeting_room_booking_test`, dropped automatically after completion).

```bash
cd server
npm run test:api
```

---

## MongoDB Notes

- **Unique compound partial index on `bookings`:**
  ```js
  { roomId: 1, date: 1, hour: 1 }
  // options: { unique: true, partialFilterExpression: { status: 'active' } }
  ```
- **Unique compound index on `rooms`:**
  ```js
  { organisationId: 1, name: 1 } // unique: true
  ```

---

## Assumptions

- Slots are fixed 1-hour blocks from `09:00` to `18:00` IST (`hour` integers `9`–`17`).
- Both `admin` and `member` accounts can book rooms.
- There are no signup, password-reset, or room-management endpoints because the application intentionally exposes only the six specified API endpoints.
- Background confirmation uses structured server logging with retry logic (no external email provider required).
