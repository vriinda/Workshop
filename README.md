## Marketing DAM (Directus + MinIO + Traefik)

Beginner-friendly Digital Asset Management for your team.

What you get:
- Directus admin at your chosen subdomain for uploads, tagging, admin controls
- MinIO for S3-compatible storage
- React frontend for fast search and preview (no downloads)
- Traefik reverse proxy with automatic HTTPS via Let's Encrypt
- One command to start, minimal configuration

### 1) Prereqs
- A Linux server with Docker and Docker Compose
- Three DNS records pointing to your server IP:
  - FRONTEND_HOST (e.g. dam.example.com)
  - DIRECTUS_HOST (e.g. admin.example.com)
  - MINIO_HOST (e.g. minio.example.com)

### 2) Configure env
Copy `.env.example` to `.env` and edit values:

```bash
cp .env.example .env
```

Set these at minimum:
- ACME_EMAIL
- FRONTEND_HOST, DIRECTUS_HOST, MINIO_HOST
- DIRECTUS_ADMIN_EMAIL, DIRECTUS_ADMIN_PASSWORD

Optional: change database and MinIO passwords.

### 3) Start the stack

```bash
docker compose pull
docker compose build
docker compose up -d
```

First run does:
- Initializes Postgres and MinIO bucket
- Boots Directus (admin at `https://$DIRECTUS_HOST`)
- Bootstraps schema: collection `assets` with fields: title, description, asset_category, product_name, date_created, file
- Creates Team role (read-only), Team user, and a long-lived API token
- Builds and serves the frontend at `https://$FRONTEND_HOST`

To view bootstrap output (for TEAM_API_TOKEN):

```bash
docker logs directus-bootstrap | grep TEAM_API_TOKEN
```

Copy the token value into `.env` under `TEAM_API_TOKEN`, then rebuild the frontend:

```bash
docker compose build frontend && docker compose up -d frontend
```

### 4) Using the DAM

- Admin panel: visit `https://$DIRECTUS_HOST` and log in with your admin credentials.
- Upload assets into the Files library and/or via the `assets` collection.
- For each asset, set:
  - Asset Category: Deck, Brochure, One Pager, Case Study, Video, GIF
  - Product Name: StudioAI, RetailAI, ConverseAI
  - Date Created
- Team portal: `https://$FRONTEND_HOST` – search by filters and preview assets. Downloads are intentionally blocked in the UI. (Server returns file URLs via Directus; do not share raw URLs.)

### 5) Notes on no-download

- The frontend disables links and uses previews only. Images are rendered as thumbnails; videos stream without a download button; PDFs are iframed without default toolbars.
- To further harden, you can add a CDN with tokenized URLs and forbid `Content-Disposition: attachment`. MinIO bucket policy is private by default.

### 6) Customization

- Change the logo and colors in `frontend/index.html` and `frontend/src/ui/App.tsx`.
- Extend fields/filters by editing the bootstrap script: `directus/bootstrap/bootstrap.sh`.

### 7) Maintenance

```bash
# View service status
docker compose ps

# Tail logs
docker compose logs -f

# Rebuild after code/env change
docker compose build && docker compose up -d

# Backup Postgres
docker exec -t directus-postgres pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB" > backup.sql
```

### 8) Troubleshooting

- Ensure DNS records resolve and ports 80/443 are open.
- If TLS fails, check `traefik` logs for ACME errors.
- If bootstrap fails, run it again:
  ```bash
  docker compose up --force-recreate --no-deps directus-bootstrap
  ```
- If frontend shows empty results, verify `TEAM_API_TOKEN` is set and role permissions exist.

### 9) Local (no DNS) quick test

If you want to test locally without TLS:
- Edit `docker-compose.yml` to expose services directly and disable Traefik TLS (advanced users).
- Or swap `PUBLIC_URL` and hosts to http and set hosts file entries.

# Workshop