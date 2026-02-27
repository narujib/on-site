# Order Management System — Backend

Backend API untuk Order Management System, dibangun dengan **Next.js 16 (App Router)**, **PostgreSQL**, dan **Prisma ORM**.

## Arsitektur

```
Route (API Handler)
  → Validate Request (Zod)
  → Call Service (Business Logic)
  → Prisma (DB Access)
  → Return Standardized Response
```

### Struktur Folder

```
├── app/api/            # API route handlers
│   ├── auth/           # Register & Login
│   └── orders/         # CRUD Orders
├── services/           # Business logic
├── validations/        # Zod schemas
├── policies/           # Authorization rules
├── lib/                # Utilities (prisma, jwt, errors, logger)
├── middleware.ts        # JWT auth middleware (Edge-compatible)
├── prisma/             # Schema, migrations, seed
└── tests/              # Jest unit & concurrency tests
```

## Prerequisites

- Node.js >= 18
- PostgreSQL
- npm

## Setup Lokal

```bash
# 1. Clone & install
git clone https://github.com/narujib/on-site
cd on-site
npm install

# 2. Setup environment
cp .env.example .env
# Edit .env dengan DATABASE_URL dan JWT_SECRET Anda

# 3. Buat database
psql -U postgres -c "CREATE DATABASE oms_db;"

# 4. Jalankan migration & seed
npx prisma migrate dev
npx prisma db seed
```

## Menjalankan Aplikasi

```bash
# Development
npm run dev

# Production
npm run build
npm start
```

## API Endpoints

### Auth

| Method | Endpoint             | Body                  | Response          |
| ------ | -------------------- | --------------------- | ----------------- |
| POST   | `/api/auth/register` | `{ email, password }` | 201 — user data   |
| POST   | `/api/auth/login`    | `{ email, password }` | 200 — `{ token }` |

### Orders (Requires Bearer Token)

| Method | Endpoint          | Body / Query                                    | Response                |
| ------ | ----------------- | ----------------------------------------------- | ----------------------- |
| POST   | `/api/orders`     | `{ product_name, quantity, price }`             | 201 — created order     |
| GET    | `/api/orders`     | `?page=1&limit=10`                              | 200 — list + pagination |
| GET    | `/api/orders/:id` | —                                               | 200 — order detail      |
| PUT    | `/api/orders/:id` | `{ product_name?, quantity?, price?, status? }` | 200 — updated order     |
| DELETE | `/api/orders/:id` | —                                               | 200 — success message   |

### Response Format

```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": "Error message" }
```

## Business Rules

- **total_price** dihitung otomatis: `quantity × price`
- Status transition: `CANCELLED → PAID` **tidak diizinkan**
- User hanya bisa akses order miliknya sendiri
- Admin bisa akses semua order
- Order dibuat dengan `prisma.$transaction`

## Menjalankan Tests

```bash
# Buat test database
psql -U postgres -c "CREATE DATABASE oms_test_db;"
npx prisma db push --url "postgresql://postgres:root@localhost:5432/oms_test_db?schema=public"

# Jalankan semua tests
npm test
```

### Test Coverage

- **Auth tests** (5): register success/fail, login success/fail, non-existent user
- **Order tests** (9): create, validation fail, unauthorized, role restriction, status rule, update, delete, pagination
- **Concurrency test** (1): 5 parallel order creations via Promise.all

**Total: 15 tests, 3 suites — all passing ✅**

## Concurrency

Order creation menggunakan `prisma.$transaction` untuk memastikan atomicity. Concurrency test membuktikan 5 request paralel berhasil tanpa race condition, dengan verifikasi:

- Semua response berhasil
- Setiap `total_price` benar
- Total row bertambah tepat 5
- Tidak ada duplikasi ID

## Seeded User

| Email         | Password | Role  |
| ------------- | -------- | ----- |
| admin@oms.com | admin123 | ADMIN |

## Tech Stack

- **Runtime**: Next.js 16 (App Router)
- **Database**: PostgreSQL + Prisma ORM 7
- **Auth**: JWT via `jose` (Edge-compatible)
- **Validation**: Zod
- **Testing**: Jest + ts-jest
- **Logging**: Structured JSON logs (user_id, endpoint, method, status, timestamp)
