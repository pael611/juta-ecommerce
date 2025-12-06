# JUTA eCommerce Property Site

A static, Bootstrap-themed property listing site powered by Supabase (database + storage) with an admin workflow for publishing listings and uploading photos/documents.

## Features
- Shared header/nav/footer templates loaded via `fetch`
- Products page with filters (location, price range, sort)
- Detail page with gallery, legal/completeness info, maps/video links, and agent info
- Admin login (Supabase Auth) + guarded admin page for adding listings
- Supabase Storage upload for photos; thumbnails and hero image on the detail page
- Environment-based configuration loaded at runtime from `.env`

## Project Structure
```
asset/
  css/
  js/
pages/
  index.html
  products.html
  detailproperti.html
  adminlogin.html
  tambahpropertyadmin.html
  template/
    header.html
    nav.html
    footer.html
script/
  env.js               # loads .env (root or pages/.env) into window.APP_ENV
  supabaseClient.js    # ensures CDN and returns cached Supabase client
  ui.js                # shared loading/error/empty helpers
  script.js            # main interactions: templates, listings fetch/render, admin insert
README.md
.gitignore
.env (not committed)
.env.example
```

## Run Locally (Windows)
```bat
cd c:\Users\pael\Documents\eCommerce
python -m http.server 8000
```
Open:
- `http://localhost:8000/pages/index.html` — Home
- `http://localhost:8000/pages/products.html` — Listings grid + filters
- `http://localhost:8000/pages/detailproperti.html?id=<listing_id>` — Property detail
- `http://localhost:8000/pages/adminlogin.html` — Admin login
- `http://localhost:8000/pages/tambahpropertyadmin.html` — Add listing (requires admin)

## Configuration (.env)
Create `.env` in the project root (or `pages/.env`). See `.env.example`.

Required keys:
- `SUPABASE_URL`: `https://<project-ref>.supabase.co`
- `SUPABASE_ANON_KEY`: public anon key
- `SUPABASE_STORAGE_BUCKET_PHOTOS`: e.g. `listing-photos`
- `SUPABASE_STORAGE_BUCKET_DOCS`: e.g. `listing-docs` (optional)
- `WHATSAPP_AGENT_NUMBER`: e.g. `6281234567890`
- `ADMIN_REDIRECT_URL`: e.g. `http://localhost:8000/pages/tambahpropertyadmin.html`
- `PASSWORD_RESET_REDIRECT_URL`: e.g. `http://localhost:8000/pages/adminlogin.html`

Notes:
- Client uses Supabase JS with the project URL + anon key. Do not use `postgresql://...` in the browser.
- Do not commit service role keys.

## Supabase Setup

1) Storage buckets
- `listing-photos` (public read) for images
- `listing-docs` (optional; keep private if sensitive, use signed URLs)

2) Tables
- `listings`: main listing data
- `listing_photos`: `listing_id`, `photo_url`, `sort_order`
- `listing_documents`: `listing_id`, `doc_url`, `doc_type`
- `admins`: `user_id`, `email`

3) Row Level Security (RLS)
- Enable RLS for all tables
- Public read policies:
```sql
create policy if not exists "listings_read_public" on public.listings for select using (true);
create policy if not exists "photos_read_public" on public.listing_photos for select using (true);
```
- Admin-only insert policies (example using `admins` membership):
```sql
create table if not exists public.admins (
  user_id uuid primary key,
  email text unique,
  created_at timestamptz default now()
);

create policy if not exists "listings_insert_admins" on public.listings
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));

create policy if not exists "photos_insert_admins" on public.listing_photos
  for insert to authenticated
  with check (exists (select 1 from public.admins a where a.user_id = auth.uid()));
```

## Admin Flow
- Login at `pages/adminlogin.html` using Supabase Auth
- If user is in `admins`, they are allowed to access `tambahpropertyadmin.html`
- On publish: insert into `listings`, upload photos to Storage, and insert rows to `listing_photos`

## Troubleshooting
- Blank listings:
  - Serve over HTTP (`python -m http.server`) — `file://` won’t work with `fetch`
  - Ensure `.env` is reachable at root or `pages/`
  - Check browser console for Supabase errors (likely RLS policies missing)
- 501 Unsupported POST:
  - Occurs when a form submits to the static server; ensure JS prevents default and uses Supabase
- Images not loading:
  - Ensure `listing-photos` bucket is public read or use signed URLs

## Deployment
- Static hosting: GitHub Pages / Netlify / Vercel
- Verify RLS and Storage policies before going live
- Use Edge Functions for privileged writes in production

## GitHub Quick Start
```bat
cd c:\Users\pael\Documents\eCommerce
git init
git add .
git commit -m "Initial commit: JUTA site with Supabase integration"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

## Credits
- Bootstrap, Font Awesome, Supabase
- © JUTA — Demo project for property listings
