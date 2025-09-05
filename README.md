### Marketing DAM - Ready-to-Run Stack

This repository provides a beginner-friendly Digital Asset Management (DAM) system using only open-source tools:

- Directus (headless CMS/admin) + Postgres
- MinIO (S3-compatible storage)
- Caddy (automatic HTTPS and reverse proxy)
- Minimal React frontend (preview-only, no downloads)

Features:
- Filter/search by Asset Category, Product Name, and Date Created
- Preview-only access for team (no original file download links)
- Simple admin panel for upload + tagging via Directus
- One-command deployment using Docker Compose

### Quick Start

1) Prerequisites
- Docker and Docker Compose installed
- A domain you control, e.g., `dam.example.com`, pointing to this server's IP (A record)

2) Configure environment
- Copy the example env and edit values:
```bash
cp .env.example .env
```
- Set `DAM_DOMAIN` to your domain, `ACME_EMAIL` for HTTPS, and secure passwords.

3) Start the stack
```bash
docker compose up -d --build
```

4) First-time setup
- Wait ~30-60 seconds for containers to initialize.
- Access Admin: `https://YOUR_DOMAIN/admin` (Directus). Log in with `DIRECTUS_ADMIN_EMAIL` and `DIRECTUS_ADMIN_PASSWORD` from `.env`.
- The seed script will create the `assets` collection and a `Team` role with preview-only permissions.

5) Upload assets (Admin)
- In Directus Admin, open `assets` collection and use the UI to add entries:
  - `title`, `file`, `asset_category`, `product_name`, `date_created`, and optional `description`.

6) Team access
- Share the main URL `https://YOUR_DOMAIN/` with your team. They can:
  - Filter by Category, Product, and Date
  - Preview assets inline
  - Not download original files (no download links are exposed)

Notes on preview-only:
- The frontend uses preview iframes and does not expose direct file URLs. To further restrict, keep the `Team` role without `files` collection permissions other than read for previews. If you need stricter controls, consider watermarking or signed URLs.

### Local Development (no domain)

1) Set `PUBLIC_URL=http://localhost` in `.env`

2) Start services
```bash
docker compose up -d --build
```

3) Access
- Admin (Directus): `http://localhost/admin`
- Frontend: `http://localhost/`
- MinIO console (for debugging): `http://localhost:9001` (user/pass from `.env`)

### Configuration Details

- Directus connects to Postgres and stores files in MinIO bucket defined by `MINIO_BUCKET`.
- Caddy serves HTTPS at your domain and routes `/admin` and API to Directus, everything else to the frontend.
- The seed script applies schema (`directus/schema.json`), creates a `Team` role, and configures read-only permissions for the `assets` collection.

### Backup & Data
- Postgres data persisted in `postgres_data` volume.
- MinIO files persisted in `minio_data` volume.

### Common Commands
```bash
# Start
docker compose up -d

# View logs
docker compose logs -f | cat

# Stop
docker compose down

# Rebuild frontend after changes
docker compose run --rm frontend-builder
docker compose restart frontend
```

### Troubleshooting
- Ensure your DNS `A` record points to this server before starting Caddy.
- If HTTPS fails initially, Caddy will retry automatically. Check `docker compose logs caddy | cat`.
- If Directus seeding fails, rerun the seed container:
```bash
docker compose rm -sf directus-seed && docker compose up -d directus-seed
```

### Security Tips
- Change all `_change_me` secrets in `.env`.
- Create individual Team user accounts in Directus and assign the `Team` role.

# Workshop