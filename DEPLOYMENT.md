# Deploying KryoHealth

## 1. Prerequisites
Node 20+, a TiDB Cloud cluster, a Cloudinary account (product/banner images), an SMTP account (order emails).

## 2. Environment variables
Copy `.env.example` and fill it in. Never commit `.env`. On Vercel/your host, set the same names in the project settings.
`AUTH_SECRET` must be 32+ random characters. Changing it later signs everyone out and makes the stored SMTP password unreadable (re-enter it in Settings).

## 3. Database
```bash
npm ci
npx prisma generate
npx prisma db push          # creates all 40 tables in TiDB (first deploy)
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='a-long-unique-passphrase' npm run db:seed
```
- The schema uses `relationMode = "prisma"` (no DB foreign keys) so it works on any TiDB version; all relation columns are indexed.
- For tracked migrations instead of `db push`: run `npx prisma migrate dev --name init` once against a dev database, commit `prisma/migrations`, then use `npx prisma migrate deploy` in production. (Migration SQL could not be generated in the build sandbox because Prisma's engine could not be downloaded there.)
- The seed is idempotent. The sample products are placeholders: replace them with verified catalog data.
- After seeding, remove `SEED_ADMIN_*` from the environment.

## 4. Build and run
```bash
npm run build     # runs prisma generate + next build
npm run start     # or deploy to Vercel / any Node host
```
Serverless note: the login/forgot-password rate limiter is in memory per instance. The database account lockout still applies everywhere. For strict global limits put a shared store (e.g. Upstash Redis) behind `lib/rate-limit.ts`.

## 5. First-run checklist
1. Log in at `/admin/login` with the seeded Super Admin, then create staff users with narrower roles (Pharmacy Manager, Inventory Manager, Order Manager, Content Manager).
2. Admin > Settings: site name, logo, contact details, SMTP (use "Send test email"), bank transfer instructions, footer, SEO.
3. Admin > Shipping: add a default zone (no provinces/cities) and a method; add province/city zones as needed. Admin > Taxes: add rates and assign them to products.
4. Admin > Pages: replace the placeholder policy text with your reviewed policies (privacy, returns, refunds, shipping, prescription).
5. Replace the sample products. Use manufacturer-verified descriptions only.
6. Place a test order (Cash on Delivery), move it through the statuses, cancel another, refund a third, and confirm stock levels and emails.

## Troubleshooting: image upload errors
The admin now shows Cloudinary's own reason. Common ones:
- **Invalid Signature**: `CLOUDINARY_API_SECRET` does not match `CLOUDINARY_API_KEY`. Re-copy both from Cloudinary > Settings > API Keys.
- **Invalid api_key / Unknown API key**: wrong key, or a key from a different Cloudinary account.
- **Invalid cloud_name**: `CLOUDINARY_CLOUD_NAME` is the short name at the top of your Cloudinary dashboard, not your login email or account name.
- **Could not reach Cloudinary**: the server has no outbound internet access, or a firewall blocks `api.cloudinary.com`.
- After editing `.env` (or host environment variables) you must **restart the server**. Next.js reads them at start-up.
- Put each value on its own line without spaces: `CLOUDINARY_CLOUD_NAME=mycloud`. Quotes and trailing spaces are stripped automatically, but a typo is not.

## 6. Production security checklist
- [ ] HTTPS only (the app sends HSTS); `APP_URL` is the https URL.
- [ ] `AUTH_SECRET` is unique, 32+ chars, stored only in the host's secret manager.
- [ ] TiDB user has only the permissions the app needs; IP allow-list or private endpoint if available; TLS on (`sslaccept=strict`).
- [ ] Seed admin password is long and unique; `SEED_ADMIN_*` removed afterwards; 2-step-verified email on that account.
- [ ] Cloudinary keys set; local uploads are refused in production.
- [ ] SMTP configured and tested; SPF/DKIM set for the sender domain.
- [ ] Prescription documents: stored in the DB table `PrescriptionFile`, readable only via `/api/prescriptions/[id]/file` (owner or `prescriptions.verify`). Enable TiDB backups and restrict who can open the database.
- [ ] Staff accounts use the least-privilege role; remove accounts when people leave.
- [ ] Review Admin audit logs (`AuditLog` table) periodically. Logins, refunds, prescription views, exports and settings changes are recorded.
- [ ] Add a payment gateway integration only through a provider-hosted checkout; the app never stores card data (online payments are recorded as pending until you verify them).
- [ ] Confirm your local pharmacy regulations for selling prescription-only medicines online and for storing prescriptions. The software enforces "approved prescription before checkout"; compliance is your responsibility.
- [ ] No medical claims in product text; use manufacturer information only.
- [ ] Set up error monitoring and database backups; run `npm audit` before each release.
