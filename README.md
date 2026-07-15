# Small Business Inventory Counter

A mobile-friendly inventory counter for pins, shirts, and guidebooks. It includes:

- `+10 bag` and `+1 pin` controls for black, yellow, and red pins
- Individual counters for shirts in M, L, XL, XXL, and XXXL
- A guidebook/module counter
- Automatic category totals and a detailed report
- Shared, persistent storage in Supabase
- Password protection using a secure, HTTP-only session cookie
- Vercel-ready Next.js deployment

## 1. Create the Supabase database

1. Sign in at https://supabase.com and create a new project.
2. Open **SQL Editor** → **New query**.
3. Copy everything from `supabase/schema.sql`, paste it, and click **Run**.
4. Open **Project Settings** → **API**.
5. Copy:
   - **Project URL**
   - **service_role key** (keep this secret; never commit it)

The SQL creates the inventory table, inserts all nine products, and adds an atomic counter function so simultaneous updates do not overwrite each other.

## 2. Run locally

1. Copy `.env.example` to `.env.local`.
2. Fill in:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
APP_PASSWORD=choose-a-strong-shared-password
SESSION_SECRET=generate-a-long-random-secret
```

Generate a session secret with:

```bash
openssl rand -base64 32
```

Then run:

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 3. Push to GitHub

Create an empty GitHub repository, then run from this project folder:

```bash
git init
git add .
git commit -m "Initial inventory counter"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
git push -u origin main
```

Do not commit `.env.local`; it is already ignored.

## 4. Deploy on Vercel

1. Sign in at https://vercel.com.
2. Select **Add New → Project** and import the GitHub repository.
3. Keep the detected framework as **Next.js**.
4. Add these environment variables in Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `APP_PASSWORD`
   - `SESSION_SECRET`
5. Select **Deploy**.
6. Open the generated `*.vercel.app` URL and enter your app password.

For later updates, push changes to the `main` branch. Vercel deploys them automatically.

## Security notes

- The Supabase service-role key is used only by server routes; it is never sent to the browser.
- Row-level security is enabled and direct browser access is revoked.
- Anyone who knows the shared app password can change inventory. Change `APP_PASSWORD` in Vercel if access should be revoked.
- Never prefix the service-role key with `NEXT_PUBLIC_`.

## Custom domain (optional)

In Vercel, open the project → **Settings → Domains**, add your domain, and follow the DNS instructions shown by Vercel.
