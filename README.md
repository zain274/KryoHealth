# KryoHealth Medical Store

Next.js 14 · TypeScript · Tailwind · Prisma 5 · TiDB Cloud

## Setup
1. `cp .env.example .env` and fill `DATABASE_URL` (TiDB Cloud string, keep `?sslaccept=strict`), `AUTH_SECRET`,
   `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (12+ chars).
2. `npm install`
3. `npx prisma generate`
4. Create tables. TiDB Cloud Serverless: `npx prisma db push` first time; for tracked migrations use `npx prisma migrate dev --name init` against a dev DB, then `npm run db:deploy` in production.
5. `npm run db:seed`
6. `npm run dev`

## Notes
- `relationMode = "prisma"`: relations enforced by Prisma, no DB foreign keys (works on any TiDB version). All FK columns are indexed.
- Money is `Decimal(12,2)`; timestamps are UTC.
- Seed products are dev placeholders only. Replace with verified catalog data.
- Roles/permissions live in `lib/permissions.ts` and are seeded to the DB; enforce them server-side.

## Auth (phase 3)
- Signed JWT (HS256, `AUTH_SECRET` 32+ chars) in an httpOnly, SameSite=Lax cookie. Customers 7 days, staff 8 hours.
- User is re-loaded from the DB on every request, so blocking a user or changing a role applies instantly.
- Changing/resetting a password invalidates all existing sessions of that user.
- Passwords: bcrypt cost 12, 10+ chars with upper/lower/number. Login: 5 failures lock the account 15 min, plus per-IP and per-email rate limits, timing-equalized lookups, generic error messages.
- Reset: random 32-byte token, only its SHA-256 stored, 1 hour, single use. `lib/mail.ts` only logs in dev until SMTP lands in phase 6.
- RBAC: `requirePermission("products.update")` in every admin page and server action; `guardApi("orders.read")` in Route Handlers. `middleware.ts` is only a coarse gate.
- Rate limiter is in-memory (single instance). On serverless, swap for a shared store.
- Tests: `npx tsx tests/auth.test.ts`

## Storefront (phase 4)
Pages: `/`, `/shop`, `/product/[slug]`, `/cart`, `/checkout`, `/order-confirmation/[n]`, `/wishlist`, `/track-order`, `/account/*`, `/blog`, CMS pages by slug (`/about-us`, `/faq`, policies…), `/sitemap.xml`, `/robots.txt`.
- Everything reads from the database. Pricing, coupons, shipping, tax and stock are recomputed server-side (`lib/services/pricing.ts`, `order.service.ts`); the browser sends only product ids and quantities.
- Order creation is one DB transaction. Stock is decremented with a guarded `UPDATE ... WHERE quantity >= n`, so concurrent orders cannot oversell. Each sale writes a `StockMovement`.
- Cart is stored in the DB (guest cart by httpOnly cookie, merged into the user cart at login).
- Prescription-only products: checkout is refused unless the user has an APPROVED prescription. Uploading and approving prescriptions arrives with admin + private storage.
- Checkout requires login. CMS/blog HTML is sanitized on render.
- Tests: `npx tsx tests/auth.test.ts` and `npx tsx tests/pricing.test.ts`.

## Admin 5a
`/admin` (login at `/admin/login`). Sidebar shows only modules the role may use; every page and action re-checks the permission on the server.
- Dashboard: widgets, 5 charts, 4 tables, range filters incl. custom dates (store timezone Asia/Karachi). Needs `reports.read` or `orders.read`.
- Products: search/filter/sort/paginate, add/edit/view, duplicate (as draft), delete (archived instead if it has order history), bulk delete/price %/stock/activate, CSV export + import (upsert by SKU).
- Categories (one level of subcategories, reorder, delete requires moving products), Brands, Inventory (stock in/out/set, history, alerts, stock report).
- Images: JPG/PNG/WebP, 5 MB, type detected from file bytes. Set `CLOUDINARY_*` for production. Without them uploads go to `public/uploads`, which works in `next dev` only (Next doesn't serve files added to `public/` after build), so production refuses uploads until Cloudinary is configured.
- CSV exports neutralise spreadsheet formulas.
- Tests: `npx tsx tests/lib.test.ts` (CSV, upload sniffing, date ranges).

## Admin 5b-1
- Orders: search/filter, detail, status flow with allowed transitions only (`NEXT` in `lib/services/order-admin.ts`), cancel (returns stock once, releases coupon, fails pending payment), delivery marks COD paid, history log, printable invoice + PDF download, customer notified (in-app + email stub).
- Payments: list/filter, verify bank transfers (+ transaction ID), mark paid/failed, full or partial refunds (full refund of a live order marks it REFUNDED and can return items to stock; stock is restored at most once per order).
- Coupons: full CRUD, activate/deactivate, usage + statistics, category/product/excluded rules by SKU. Used coupons are archived, not erased.
- Customers: search, profile, edit, block/unblock (signs them out), CSV export, delete = anonymise (orders kept for accounting).
- Prescriptions: customers upload JPG/PNG/WebP/PDF (4 MB). Files are stored in the database table `PrescriptionFile` and only readable through `/api/prescriptions/[id]/file` by the owner or staff with `prescriptions.verify` (staff views are audit-logged). Approve/reject with notes, link to orders. Checkout needs an APPROVED one.
- Reviews: approve/reject/delete/flag/reply; product rating recalculated on every moderation. Shoppers can report a review.
- Tests: `npx tsx tests/orders.test.ts`.
- Schema changed: new `PrescriptionFile` model (run `prisma db push` again).

## Admin 5b-2
- Banners (first active banner replaces the default hero), Pages (publish/unpublish/delete, HTML sanitised on save and on render), Blog (+ categories, tags, SEO fields), Shipping zones/methods (city > province > default zone is applied at checkout), Taxes, Suppliers, Purchases (receiving adds stock + movement, can update cost price), Reports (10 reports, CSV/Excel/PDF), Settings (general, social, SEO, email, footer; SMTP password stored encrypted and never sent back to the browser).
- SMTP email (nodemailer) from Settings or `SMTP_*` env; failures never block orders. Dashboard and reports use the time zone from Settings.
- Deployment: see `DEPLOYMENT.md` (env, DB, build, first-run and production security checklists).

## Real photos (do this before launch)
- Admin > Products > **Bulk photos**: upload many photos at once, named by SKU (`SKU.jpg` = main image, `SKU__2.jpg` = gallery). Needs the Cloudinary keys in production.
- Admin > Banners: upload your own hero photo (it replaces the default hero).
- Admin > Categories: upload a category image (it replaces the category icon).
- Use manufacturer or supplier photos you have the right to use. White-background packshots look best.
- Starter page text (About, FAQ, policies) is in `prisma/page-content.ts`. It describes how the store works; have returns, refunds, privacy and terms reviewed before launch. Edit anytime in Admin > Pages.
- The homepage trust row and header mention original products, fast delivery, easy returns and 24/7 support. Only keep claims you can honour.

## Product images
The 5 sample products use generic illustrations in `public/products/` (regenerate with `node scripts/make-product-images.mjs`). `npm run db:seed` attaches them to products that have no image. They are not real product photos or brand packaging: upload real photos in Admin > Products (Cloudinary).

## Tests
`npx tsx tests/{auth,pricing,lib,orders}.test.ts`

## Known gaps
- Never run against a live TiDB here (sandbox cannot reach it); type-check, production build, unit tests and a route smoke test pass. Run through the first-run checklist in `DEPLOYMENT.md` on your database.
- No generated SQL migration files (Prisma's engine could not be downloaded in the sandbox). Use `prisma db push` or `prisma migrate dev` once.
- "Online payment" is recorded as a pending payment you verify manually; no gateway SDK is integrated.
- Currency setting is a code used in structured data; prices display as Rs.
- CMS/blog editors are plain HTML textareas (sanitised), not a visual editor.

## Status
All phases built: setup, database, auth/RBAC, storefront, admin (dashboard, catalog, inventory, orders, payments, coupons, customers, prescriptions, reviews, banners, pages, blog, shipping, taxes, suppliers, purchases, reports, settings), deployment docs.
