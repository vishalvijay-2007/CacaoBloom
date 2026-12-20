# CacaoBloom — Luxury Chocolate E-Commerce & Private Owner Admin Platform

**Tagline:** *Bites. Big Happiness!*  
**Notification Policy:** **Admin Website Only** — All order, payment proof, approval, rejection, Contact Us, and cancellation notifications appear strictly inside the private Admin Website Notification Center. **All external notification channels (Email / Resend, SMS / Twilio, WhatsApp Business API) are completely disabled.**

---

## Architecture Overview

This project runs as a **single Express + TypeScript backend** (`server.ts`) paired with **two strictly isolated Vite frontend entry points**:

- **Customer Website** (`index.html` → `dist/assets/customer-*.js` + lazy Three.js 3D chunks)
  - Ultra-premium 3D chocolate showcase with interactive hero & product previews.
  - Original 7 handcrafted 5-piece chocolates (`Dark Chocolate` / `White Chocolate` options).
  - Cart persistence, authoritative server-side totals (`subtotal + ₹50 delivery`), dynamic exact-amount NPCI Paytm UPI QR (`e.vibitha@ptyes` / `Vibitha Sri Yazhine E`) alongside the original uploaded Paytm QR (`/assets/aistudio/qr_code_7ffb4b5b.jpeg`).
  - Official CacaoBloom logo (`/assets/aistudio/logo_fbf7b000.jpeg`) integrated across loader, header, homepage, footer, and admin portal.
  - Payment proof screenshot upload + UTR submission with `clientRequestId` idempotency and duplicate UTR protection (`409`).
  - Contact Us form, About, Privacy Policy, Terms & Conditions.
- **Private Owner Admin Website** (`admin.html` → `dist/assets/admin-*.js`)
  - Owner-only JWT authentication stored **strictly in JS memory** (never in `localStorage`).
  - One-time owner account setup (`/admin`), automatically locked (`403`) after claiming.
  - Real-time WebSocket alerts (`/ws/admin`) with automatic reconnect + polling fallback.
  - **9 Focused Owner Sections:**
    1. Dashboard (orders, verified sales, pending proofs, customers, recent orders)
    2. Notifications (in-dashboard centre: *New Order Received*, *New Payment Proof Submitted*, *Payment Verification Required*, *Payment Approved*, *Payment Rejected*, *New Customer Message Received*)
    3. All Orders (complete order, customer address/PIN, payment screenshot/UTR, status updates)
    4. Payment Verification (zoomable proof viewer, Approve / Reject with reason / Refund)
    5. Contact Inbox (read, search, filter, mark read/unread, internal admin notes, archive, delete)
    6. Sales Reports (daily & monthly sales, best sellers, variant breakdown)
    7. Products (add, edit prices/details, toggle availability, archive)
    8. Customers (grouped records, addresses, order history, verified spend)
    9. Settings (logo, original Paytm QR, UPI details, Admin-Only Notification Policy, Audit Logs)

---

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Express + Vite dev server on port `3000` |
| `npm run seed` | Seed the 7 original CacaoBloom products and default Paytm QR metadata |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Build isolated production bundles (`index.html` + `admin.html`) into `dist/` |
| `npm start` | Run the Express server (`tsx server.ts`) |
| `npm test` | Run automated unit, API integration, security, E2E workflow & bundle isolation tests |

---

## Health Check Endpoint

```
GET /api/health
```

Returns server status, database mode (`mongodb` or `local_file`), uptime, timestamp, `ownerEmailDisabled: true`, `externalNotificationsDisabled: true`, `adminOnlyNotifications: true`, and `channels: { email: false, sms: false, whatsapp: false }` — **never exposes secrets**.

---

## Environment Variables (`.env`)

Copy `.env.example` to `.env` and fill in your credentials (never commit `.env`):

- `PORT=3000`
- `NODE_ENV=production`
- `APP_URL`, `CUSTOMER_URL`, `ADMIN_URL`
- `JWT_SECRET` (strong random 32+ byte secret), `JWT_EXPIRES_IN=8h`
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` (optional env-managed credentials; otherwise claim once on `/admin`)
- `MONGODB_URI` (optional; falls back safely to `./data/cacaobloom-store.json` when unset)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional; falls back safely to `./uploads/`)
- `DEFAULT_DELIVERY_CHARGE=50`

No Resend, Twilio, or WhatsApp credentials are used — external notifications are permanently disabled.

---

## Security Highlights

- Helmet security headers, strict CORS allowlist, and rate limiting on auth and order routes.
- All order totals are recalculated server-side; client-tampered totals are rejected (`409 AMOUNT_MISMATCH`).
- Bcrypt password hashing, HMAC-signed JWTs, constant-time comparisons, and Zod input validation.
- Payment proofs require Admin JWT authentication when served from local disk.
- Zero business or customer data is ever transmitted to external email, SMS, or WhatsApp services.
