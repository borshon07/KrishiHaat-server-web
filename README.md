# KrishiHaat (Server)

**REST API for the Farm-to-Home Harvest Pre-Order Platform**

This repository is the **Express.js + MongoDB API** of KrishiHaat. Verified farmer groups (Operators) post upcoming harvest batches, buyers pre-order by the kg and pay online, and the Admin manages crops, users and analytics. The Next.js client lives in the [client repository](https://github.com/borshon07/KrishiHaat-client-web).

## Links

| | |
|---|---|
| Live API | `<your-server-url>` |
| Live site | https://krishi-haat-web.vercel.app |
| Server repo | https://github.com/borshon07/KrishiHaat-server-web |
| Client repo | https://github.com/borshon07/KrishiHaat-client-web |

## Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | `admin@krishihaat.com` | `<password>` |
| Operator (verified) | `operator1@krishihaat.com` | `<password>` |
| Operator (verified) | `operator2@krishihaat.com` | `<password>` |
| User (Buyer) | `buyer@krishihaat.com` | `<password>` |

## Key Features

- **Modular architecture:** every feature has its own `route`, `controller`, `service` and Mongoose `model`.
- **Token verification and role middlewares:** `verifyToken`, `verifyUser`, `verifyOperator`, `verifyVerifiedOperator` and `verifyAdmin`. A missing or invalid token returns `401`, and a wrong role returns `403`. Data is always filtered by the email from the token, never by an email sent by the client.
- **Batch rules enforced on the server:** only verified operators can create batches from active crops, status transitions follow Open → Dispatched → Delivered or Open → Cancelled, and an edit cannot lower `totalKg` below the kg already sold.
- **Server-side search, filter, sort and pagination** for harvest batches.
- **No overselling:** the payment success route reduces `availableKg` with one atomic `findOneAndUpdate({ availableKg: { $gte: qty } })` inside a transaction. If the kg is gone, the order becomes `cancelled` / `refund_pending` and the payment record is kept for the refund.
- **Server-calculated totals:** `totalAmount` is never taken from the client.
- **Payments:** Stripe Checkout (test mode), verified on the server before an order is confirmed.
- **AI assistant:** Google Gemini with a KrishiHaat system instruction and live data from open batches. The API key never leaves the server.
- **Dashboard statistics** built with MongoDB aggregation pipelines (`$match`, `$group`, `$sum`, `$lookup`).

> **Payment note:** this project uses **Stripe (test mode)** instead of SSLCommerz, with the mentor's approval.
> Test card: `4242 4242 4242 4242`, any future expiry date, any CVC.

## Tech Stack

Node.js, Express 5, TypeScript, MongoDB with Mongoose, JWT verification with `jose` (remote JWKS from the client app), Stripe, Google Gemini (`@google/genai`).

## NPM Packages

**Dependencies:** `express`, `mongoose`, `mongodb`, `cors`, `dotenv`, `jose`, `stripe`, `@google/genai`, `@vercel/functions`, `@types/node`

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

Creates the demo accounts, 8 crops, 12 batches (open, sold out, dispatched and delivered) and a few paid orders. The seed signs accounts up through the client's Better Auth endpoint, so the client must be running and both apps must use the same MongoDB database. Check the `authUrl` constant at the top of `src/seed.ts` before running it.

## Environment Variables

Create a `.env` file in the project root. Never commit it.

| Variable | Purpose |
|---|---|
| `PORT` | Port for local development (default `5000`) |
| `MONGODB_URI` | MongoDB connection string. Use the same database as the client |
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
| GET | `/batches` | Open batches. Query: `search`, `category`, `district`, `sort` (`latest`, `price-asc`, `price-desc`, `harvest-soon`), `page`, `limit`, `available` |
| GET | `/batches/:id` | Batch details |
| GET | `/crops` | Crop list |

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

## Deployment

Deployed on Vercel.

- Add the client's production domain to the CORS allowed origins (`CLIENT_URL`).
- Stripe `success_url` and `cancel_url` point to the deployed server through `SERVER_URL`, never to localhost.
- Set every environment variable above in the Vercel project settings.
- Use the same Vercel function region as the MongoDB Atlas cluster for faster responses.