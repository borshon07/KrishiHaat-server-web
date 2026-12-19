# KrishiHaat (Server)

**REST API for the Farm-to-Home Harvest Pre-Order Platform**

This repository is the **Express.js + MongoDB API** of KrishiHaat. Verified farmer groups (Operators) post upcoming harvest batches, buyers pre-order by the kg and pay online, and the Admin manages crops, users and analytics. The Next.js client lives in the [client repository](https://github.com/borshon07/KrishiHaat-client-web).

## Links

| | |
|---|---|
| Live API | https://krishi-haat-server-web.vercel.app |
| Live site | https://krishi-haat-web.vercel.app |
| Server repo | https://github.com/borshon07/KrishiHaat-server-web |
| Client repo | https://github.com/borshon07/KrishiHaat-client-web |

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@krishihaat.com` | `Demo1234` |
| Operator (verified) | `operator1@krishihaat.com` | `Demo1234` |
| Operator (verified) | `operator2@krishihaat.com` | `Demo1234` |
| User (Buyer) | `buyer@krishihaat.com` | `Demo1234` |

## Key Features

- **Modular architecture:** every feature lives in its own module with its own `route`, `controller` and `service`, plus a Mongoose `model` where the module owns data.
- **Token verification and role middlewares:** `verifyToken`, `verifyUser`, `verifyOperator`, `verifyVerifiedOperator` and `verifyAdmin`. A missing or invalid token returns `401`, and a wrong role returns `403`. Data is always filtered by the email from the token, never by an email sent by the client.
- **Batch rules enforced on the server:** only verified operators can create batches from active crops, status transitions follow Open → Dispatched → Delivered or Open → Cancelled, and an edit cannot lower `totalKg` below the kg already sold.
- **Server-side search, filter, sort and pagination** for harvest batches.
- **No overselling:** the payment success route reduces `availableKg` with one atomic `findOneAndUpdate({ availableKg: { $gte: qty } })` inside a transaction. If the kg is gone, the order becomes `cancelled` / `refund_pending` and the payment record is kept for the refund. A payment confirmed twice is counted only once.
- **Server-calculated totals:** `totalAmount` is never taken from the client.
- **Payments:** Stripe Checkout (test mode), verified on the server before an order is confirmed.
- **AI assistant:** Google Gemini with a KrishiHaat system instruction and live data from the open batches. The API key never leaves the server.
- **Dashboard statistics** built with MongoDB aggregation pipelines (`$match`, `$group`, `$sum`, `$lookup`).

> **Payment note:** SSLCommerz sandbox registration was not available, so this project uses **Stripe in test mode**.
> Test card: `4242 4242 4242 4242`, any future expiry date, any CVC.

## Business Rules

- Only an operator with `isVerified: true` can create a batch, and only from an active crop.
- A buyer can order only from an `open` batch whose harvest date has not passed. The quantity must be a whole number, at least `minOrderKg` and not more than `availableKg`.
- `availableKg` goes down only after a validated payment.
- A batch can be edited only while it is `open`, and deleted only if it has no paid orders.
- Cancelling an open batch turns its paid orders into `cancelled` with `refund_pending`.
- A crop used by any batch cannot be deleted. The admin can only deactivate it.

## Tech Stack

Node.js, Express 5, TypeScript, MongoDB with Mongoose, JWT verification with `jose` (remote JWKS from the client app), Stripe, Google Gemini (`@google/genai`).

## NPM Packages

**Dependencies:** `express`, `mongoose`, `mongodb`, `cors`, `dotenv`, `jose`, `stripe`, `@google/genai`, `@types/node`

**Dev dependencies:** `typescript`, `tsx`, `nodemon`, `@types/express`, `@types/cors`

## Getting Started

```bash
git clone https://github.com/borshon07/KrishiHaat-server-web.git
cd KrishiHaat-server-web
npm install
cp .env.example .env   # then fill in the values
npm run dev
```

The API runs on http://localhost:5000.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start with nodemon and tsx |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run the compiled server |

### Seed data

```bash
npx tsx src/seed.ts
```

Creates the demo accounts, 8 crops, 12 batches (open, sold out, dispatched and delivered) and a few paid orders. The seed signs accounts up through the client's Better Auth endpoint, so the client must be reachable and both apps must use the same MongoDB database. Check the `authUrl` constant at the top of `src/seed.ts` before running it. Better Auth allows only a few sign-ups every 10 seconds, so if the seed stops halfway, wait a minute and run it again.

## Environment Variables

Create a `.env` file in the project root (copy `.env.example`). Never commit it.

| Variable | Purpose |
|---|---|
| `PORT` | Port for local development (default `5000`) |
| `MONGODB_URI` | MongoDB connection string, ending with the database name. Use the same database as the client |
| `CLIENT_URL` | Public URL of the client. It must match the client's `BETTER_AUTH_URL`, **one URL only**, no trailing slash |
| `SERVER_URL` | Public URL of this server (used for Stripe callbacks) |
| `STRIPE_SECRET_KEY` | Stripe secret key. Use a `sk_test_...` key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Gemini model name (optional, has a default) |

## Project Structure

```
src/
├── app.ts                 # Express app, CORS, routes
├── server.ts              # Local entry point
├── seed.ts
├── config/                # env config and database connection
├── middlewares/           # auth (verifyToken and role checks), errorHandler
├── utils/AppError.ts
└── modules/
    ├── ai/                # Gemini assistant
    ├── batch/
    ├── crop/
    ├── dashboard/         # stats and aggregation
    ├── order/
    ├── payment/
    └── user/
```

## Database

Five collections hold the app's own data: `users` (managed by Better Auth on the client), `crops`, `batches`, `orders` and `payments`. Better Auth also creates `session`, `account`, `verification` and `jwks`.

> Never change `BETTER_AUTH_SECRET` on the client after first use. The `jwks` keys are encrypted with it, and a changed secret breaks token creation until the `jwks` collection is cleared.

## API Reference

All routes start with `/api`. Protected routes need `Authorization: Bearer <jwt>`.

### Public

| Method | Route | Description |
|---|---|---|
| GET | `/batches` | Open batches. Query: `search`, `category`, `district`, `sort` (`latest`, `price-asc`, `price-desc`, `harvest-soon`), `page`, `limit` |
| GET | `/batches/:id` | Batch details |
| GET | `/crops` | Crop list (`?active=true` for active crops only) |

### Buyer (`verifyToken`, `verifyUser`)

| Method | Route | Description |
|---|---|---|
| POST | `/orders` | Create an order and start the payment |
| GET | `/orders/my` | My orders |
| GET | `/orders/tran/:tranId` | One of my orders by transaction id |
| GET | `/payments/my` | My payment history |
| GET | `/user/stats` | My dashboard numbers |
| POST | `/ai/assistant` | Ask the Harvest Assistant |

### Operator (`verifyToken`, `verifyOperator` / `verifyVerifiedOperator`)

| Method | Route | Description |
|---|---|---|
| GET | `/batches/mine` | My batches |
| POST | `/batches` | Create a batch (verified operator) |
| PATCH | `/batches/:id` | Edit a batch while it is open (verified operator) |
| PATCH | `/batches/:id/status` | Change the batch status (verified operator) |
| DELETE | `/batches/:id` | Delete a batch without paid orders (verified operator) |
| GET | `/batches/:id/orders` | Buyers of one batch |
| GET | `/operator/stats` | My dashboard numbers |

### Admin (`verifyToken`, `verifyAdmin`)

| Method | Route | Description |
|---|---|---|
| POST / PATCH / DELETE | `/crops`, `/crops/:id` | Crop CRUD |
| GET | `/admin/users` | All users |
| PATCH | `/admin/users/:id/verify` | Verify or unverify an operator |
| GET | `/admin/batches` | All batches |
| GET | `/admin/payments` | All transactions and total revenue |
| GET | `/admin/stats` | Overview numbers and chart data |

### Payment callbacks

| Method | Route | Description |
|---|---|---|
| GET | `/payment/success` | Verifies the Stripe session, confirms the order, reduces `availableKg`, then redirects to the client |
| GET | `/payment/cancel` | Marks the order as failed and redirects to the client |

## Troubleshooting

| Problem | Fix |
|---|---|
| `Something went wrong` from every route | The database connection failed. Check `MONGODB_URI` (it must end with the database name) and the Atlas Network Access list |
| `401 Unauthorized` on protected routes | `CLIENT_URL` does not match the client's `BETTER_AUTH_URL`, or the token expired |
| CORS error in the browser | `CLIENT_URL` is not exactly the address the browser uses |
| Stripe redirects to the wrong place | `SERVER_URL` still points to localhost |

## Deployment

Deployed on Vercel.

- Add the client's production domain to the CORS allowed origins (`CLIENT_URL`).
- Stripe `success_url` and `cancel_url` point to the deployed server through `SERVER_URL`, never to localhost.
- Set every environment variable above in the Vercel project settings, then redeploy.
- Allow access from anywhere (`0.0.0.0/0`) in MongoDB Atlas Network Access, because Vercel IP addresses change.
- Use the same Vercel function region as the MongoDB Atlas cluster for faster responses.