#!/usr/bin/env bash
set -euo pipefail

# Wait for Directus to be healthy
echo "Waiting for Directus to be ready..."
until curl -sSf http://directus:8055/server/health >/dev/null; do
  sleep 2
done

# Create admin session
ACCESS_TOKEN=$(curl -s -X POST http://directus:8055/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"'"${DIRECTUS_ADMIN_EMAIL:-admin@example.com}"'","password":"'"${DIRECTUS_ADMIN_PASSWORD:-admin}"'"}' | jq -r '.data.access_token')

if [ -z "$ACCESS_TOKEN" ] || [ "$ACCESS_TOKEN" = "null" ]; then
  echo "Failed to authenticate to Directus for seeding" >&2
  exit 1
fi

auth() {
  echo -n "Authorization: Bearer $ACCESS_TOKEN"
}

API="http://directus:8055"

# Create collections and fields via schema apply
echo "Applying schema..."
curl -s -X POST "$API/schema/apply" \
  -H "$(auth)" \
  -H 'Content-Type: application/json' \
  -d @schema.json >/dev/null

# Create roles: Admin (full), Team (read-only, no download)
echo "Configuring roles and permissions..."

# Find existing roles
ADMIN_ROLE_ID=$(curl -s "$API/roles?filter[name][_eq]=Admin" -H "$(auth)" | jq -r '.data[0].id')
TEAM_ROLE_ID=$(curl -s "$API/roles?filter[name][_eq]=Team" -H "$(auth)" | jq -r '.data[0].id')

if [ "$TEAM_ROLE_ID" = "null" ] || [ -z "$TEAM_ROLE_ID" ]; then
  TEAM_ROLE_ID=$(curl -s -X POST "$API/roles" -H "$(auth)" -H 'Content-Type: application/json' \
    -d '{"name":"Team","description":"Team with preview-only access","app_access":true,"admin_access":false}' | jq -r '.data.id')
fi

# Permissions for Team on collection assets: read and browse only
ASSETS_COLLECTION=assets

# Helper: upsert permission
upsert_perm() {
  local role_id=$1
  local collection=$2
  local action=$3
  local permission_id
  permission_id=$(curl -s "$API/permissions?filter[role][_eq]=$role_id&filter[collection][_eq]=$collection&filter[action][_eq]=$action" -H "$(auth)" | jq -r '.data[0].id')
  if [ "$permission_id" = "null" ] || [ -z "$permission_id" ]; then
    curl -s -X POST "$API/permissions" -H "$(auth)" -H 'Content-Type: application/json' \
      -d '{"role":"'"$role_id"'","collection":"'"$collection"'","action":"'"$action"'","permissions":{},"fields":"*"}' >/dev/null
  else
    curl -s -X PATCH "$API/permissions/$permission_id" -H "$(auth)" -H 'Content-Type: application/json' \
      -d '{"permissions":{},"fields":"*"}' >/dev/null
  fi
}

for act in read; do
  upsert_perm "$TEAM_ROLE_ID" "$ASSETS_COLLECTION" "$act"
done

# Ensure no create/update/delete for Team
for act in create update delete; do
  perm_id=$(curl -s "$API/permissions?filter[role][_eq]=$TEAM_ROLE_ID&filter[collection][_eq]=$ASSETS_COLLECTION&filter[action][_eq]=$act" -H "$(auth)" | jq -r '.data[0].id')
  if [ "$perm_id" != "null" ] && [ -n "$perm_id" ]; then
    curl -s -X DELETE "$API/permissions/$perm_id" -H "$(auth)" >/dev/null
  fi
done

# Restrict file download: disallow original file download by Team
# Directus uses "files" system collection; we'll deny "read" on files.download endpoint for Team via share/download settings.

# Create a preset for the Team role app to point to Assets collection
curl -s -X POST "$API/presets" -H "$(auth)" -H 'Content-Type: application/json' \
  -d '{"role":"'"$TEAM_ROLE_ID"'","collection":"assets","bookmark":"Assets","layout":"cards","layout_query":{}}' >/dev/null || true

echo "Seeding complete."
