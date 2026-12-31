# Bank API

An Express and MongoDB starter with `users`, `accounts`, and `paymentHistory`
collections. It includes password-hashed authentication, role checks, owner-scoped
accounts, internal transfers, and account payment history. It is a learning starter,
not a production banking or money-transfer system.

## Setup

1. Copy `.env.example` to `.env`.
2. Set `MONGODB_URI` to your MongoDB connection string. If omitted outside
   production, the app uses local MongoDB at `127.0.0.1:27017`. Set `JWT_SECRET`
   to a long, random secret in `.env` to keep login tokens valid across restarts.
   Generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`
   and keep the value private. If omitted in development, a temporary secret is
   generated and existing tokens become invalid whenever the server restarts.
3. Run `npm install` and `npm start`.

Production startup requires both `MONGODB_URI` and `JWT_SECRET`. Do not rely on
the local MongoDB or temporary JWT defaults for deployments.

The app connects to the `bankdb` database by default; set `MONGODB_DB` to change it.
The MongoDB client uses the driver's defaults; tune pool settings only after
measuring the deployment's concurrency and connection limits.
Registration creates a user and zero-balance checking account. If account setup
fails, the incomplete user is removed. Internal transfers require MongoDB to run
as a replica set (including local development) or on a sharded cluster such as
Atlas. Balance adjustments use transactions when available and fall back to
version-checked balance updates plus a separate audit write on standalone MongoDB.
That fallback attempts a compensating rollback if audit writing fails, but a
process or machine failure between writes can still leave the balance and history
out of sync; use a replica set for reliable financial records.
For local MongoDB, configure `mongod` with `replication.replSetName: rs0`,
restart it, and run `rs.initiate()` once in `mongosh`. Set
`MONGODB_URI=mongodb://127.0.0.1:27017/?replicaSet=rs0` in `.env`, then restart
the API.

To create the first super admin, set `SUPER_ADMIN_NAME`, `SUPER_ADMIN_EMAIL`, and
`SUPER_ADMIN_PASSWORD` in `.env`, then run `npm run seed:superadmin`. The script
only activates an existing user when it is the disabled playground super-admin
fixture; it refuses to overwrite other users. There is no default password for
the sample user: the `!disabled-playground-fixture!` value in MongoDB is only a
placeholder, not a password. Choose a password of at least 10 characters in
`SUPER_ADMIN_PASSWORD`, then use that password to sign in.

## Roles

- `user`: register, log in, open accounts for themselves, and view their accounts.
- `admin`: manage ordinary users and view/open accounts for any user.
- `superAdmin`: all admin abilities and permission to create admin users.

Public registration always assigns the `user` role and creates an active USD
checking account with a zero balance. Users cannot choose an elevated role while
registering. No payment history is fabricated at signup; the account's history
starts empty and records real transfers and authorized balance adjustments.
`superAdmin` is created only by the seed script.

## Endpoints

- `GET /api/health` — API health check
- `POST /api/auth/register` — create a user: `{ "name": "Alex", "email": "alex@example.com", "password": "use-a-long-password" }`
- `POST /api/auth/login` — login with `{ "email": "alex@example.com", "password": "use-a-long-password" }`
- `GET /api/users/me` — current authenticated user
- `GET /api/users` — list users (admin/superAdmin)
- `POST /api/users` — create user (admin); create user or admin (superAdmin)
- `DELETE /api/users/:userId` — superAdmin-only deactivation; closes the user's accounts and preserves payment/adjustment history; the signed-in user cannot deactivate themselves
- `POST /api/accounts` — open an account for yourself; accepts `type` (`checking`, `savings`, `business`) and optional `currency` (ISO 4217)
- `GET /api/accounts` — list your accounts (staff can list all)
- `GET /api/accounts/:accountId` — read an account if owner or staff
- `GET /api/accounts/:accountId/payments?limit=20` — account payment history (owner/staff)
- `PATCH /api/accounts/:accountId/balance` — superAdmin-only credit/debit with an `Idempotency-Key` header and `{ "direction": "credit", "amount": 25.00, "description": "Adjustment reason" }`
- `POST /api/payments/transfers` — transfer between accounts; requires an `Idempotency-Key` header and `{ "fromAccountId": "...", "toAccountId": "...", "amount": 12.50 }`

Login and registration are public and do not require a token. After login, send the
returned token as `Authorization: Bearer <token>` for protected endpoints. New accounts are opened
with a zero balance. Super admins can review all accounts and make auditable
credits/debits; each adjustment requires a reason and supports idempotent retries.
Account history includes both transfers and balance adjustments. Transfers debit
and credit in minor currency units and write their history record atomically.
Reusing an idempotency key for the same operation returns the original result;
using it for different details is rejected. Run `playground-1.mongodb.js` in
MongoDB Compass Playground or `mongosh` once to create the balance-adjustment
validator and indexes.
