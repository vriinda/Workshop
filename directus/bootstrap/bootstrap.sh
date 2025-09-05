#!/bin/sh
set -e

DIRECTUS_URL=${DIRECTUS_URL:-http://directus:8055}

echo "Waiting for Directus at $DIRECTUS_URL..."
until curl -sSf "$DIRECTUS_URL/server/ping" >/dev/null 2>&1; do
  sleep 3
done

echo "Logging in as admin..."
ADMIN_TOKEN=$(curl -sS -X POST "$DIRECTUS_URL/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"'"$DIRECTUS_ADMIN_EMAIL"'","password":"'"$DIRECTUS_ADMIN_PASSWORD"'"}' | jq -r '.data.access_token')

if [ -z "$ADMIN_TOKEN" ] || [ "$ADMIN_TOKEN" = "null" ]; then
  echo "Failed to obtain admin token" >&2
  exit 1
fi

auth() { echo -H "Authorization: Bearer $ADMIN_TOKEN"; }

# Create "assets" collection if not exists
echo "Ensuring collection 'assets' exists..."
EXISTS=$(curl -sS "$DIRECTUS_URL/collections/assets" $(auth) | jq -r '.data.collection // empty' || true)
if [ -z "$EXISTS" ]; then
  curl -sS -X POST "$DIRECTUS_URL/collections" $(auth) -H 'Content-Type: application/json' -d @- <<'JSON'
{
  "collection": "assets",
  "meta": {
    "icon": "inventory_2",
    "display_template": "{{title}}"
  },
  "schema": {
    "name": "assets"
  }
}
JSON
  echo
fi

create_field() {
  FIELD_KEY=$1
  PAYLOAD=$2
  if ! curl -sS "$DIRECTUS_URL/fields/assets/$FIELD_KEY" $(auth) | jq -e '.data.id' >/dev/null 2>&1; then
    echo "$PAYLOAD" | curl -sS -X POST "$DIRECTUS_URL/fields" $(auth) -H 'Content-Type: application/json' -d @-
    echo
  fi
}

echo "Ensuring fields exist..."

# Title
create_field "title" '{
  "collection": "assets",
  "field": "title",
  "type": "string",
  "meta": {"interface": "input", "required": true}
}'

# Description
create_field "description" '{
  "collection": "assets",
  "field": "description",
  "type": "text",
  "meta": {"interface": "textarea"}
}'

# Asset Category enum
create_field "asset_category" '{
  "collection": "assets",
  "field": "asset_category",
  "type": "string",
  "meta": {
    "interface": "select-dropdown",
    "options": {"choices": [
      {"text": "Deck", "value": "Deck"},
      {"text": "Brochure", "value": "Brochure"},
      {"text": "One Pager", "value": "One Pager"},
      {"text": "Case Study", "value": "Case Study"},
      {"text": "Video", "value": "Video"},
      {"text": "GIF", "value": "GIF"}
    ]}
  }
}'

# Product Name enum
create_field "product_name" '{
  "collection": "assets",
  "field": "product_name",
  "type": "string",
  "meta": {
    "interface": "select-dropdown",
    "options": {"choices": [
      {"text": "StudioAI", "value": "StudioAI"},
      {"text": "RetailAI", "value": "RetailAI"},
      {"text": "ConverseAI", "value": "ConverseAI"}
    ]}
  }
}'

# Date Created
create_field "date_created" '{
  "collection": "assets",
  "field": "date_created",
  "type": "date",
  "meta": {"interface": "datetime", "display": "datetime"}
}'

# File (relation to directus_files)
create_field "file" '{
  "collection": "assets",
  "field": "file",
  "type": "uuid",
  "schema": {"is_nullable": false},
  "meta": {
    "interface": "file",
    "special": ["file"],
    "required": true,
    "note": "Upload or select the underlying file"
  }
}'

# Create a "Team" role with limited permissions
echo "Ensuring 'Team' role exists..."
TEAM_ROLE_ID=$(curl -sS "$DIRECTUS_URL/roles" $(auth) | jq -r '.data[] | select(.name=="Team") | .id' | head -n1)
if [ -z "$TEAM_ROLE_ID" ]; then
  TEAM_ROLE_ID=$(curl -sS -X POST "$DIRECTUS_URL/roles" $(auth) -H 'Content-Type: application/json' -d '{
    "name": "Team",
    "description": "Read-only access to marketing assets (preview only)",
    "admin_access": false,
    "app_access": true
  }' | jq -r '.data.id')
fi

echo "Configuring permissions for 'Team' role..."
# Grant read on assets
ASSETS_PERMISSION_ID=$(curl -sS "$DIRECTUS_URL/permissions?filter[role][_eq]=$TEAM_ROLE_ID&filter[collection][_eq]=assets&filter[action][_eq]=read" $(auth) | jq -r '.data[0].id // empty')
ASSETS_PERMISSION_BODY='{"role":"'$TEAM_ROLE_ID'","collection":"assets","action":"read","permissions":{},"fields":["*"]}'
if [ -z "$ASSETS_PERMISSION_ID" ]; then
  curl -sS -X POST "$DIRECTUS_URL/permissions" $(auth) -H 'Content-Type: application/json' -d "$ASSETS_PERMISSION_BODY" >/dev/null
else
  curl -sS -X PATCH "$DIRECTUS_URL/permissions/$ASSETS_PERMISSION_ID" $(auth) -H 'Content-Type: application/json' -d "$ASSETS_PERMISSION_BODY" >/dev/null
fi

# Disallow create/update/delete on assets
for ACTION in create update delete; do
  ID=$(curl -sS "$DIRECTUS_URL/permissions?filter[role][_eq]=$TEAM_ROLE_ID&filter[collection][_eq]=assets&filter[action][_eq]=$ACTION" $(auth) | jq -r '.data[0].id // empty')
  BODY='{"role":"'$TEAM_ROLE_ID'","collection":"assets","action":"'$ACTION'","permissions":false,"fields":[]}'
  if [ -z "$ID" ]; then
    curl -sS -X POST "$DIRECTUS_URL/permissions" $(auth) -H 'Content-Type: application/json' -d "$BODY" >/devnull 2>&1 || true
  else
    curl -sS -X PATCH "$DIRECTUS_URL/permissions/$ID" $(auth) -H 'Content-Type: application/json' -d "$BODY" >/dev/null || true
  fi
done

# Limit directus_files: allow read basic fields to render previews; block writes
FILES_PERMISSION_ID=$(curl -sS "$DIRECTUS_URL/permissions?filter[role][_eq]=$TEAM_ROLE_ID&filter[collection][_eq]=directus_files&filter[action][_eq]=read" $(auth) | jq -r '.data[0].id // empty')
FILES_FIELDS='["id","title","type","filename_download","filesize","width","height","duration","folder"]'
FILES_BODY='{"role":"'$TEAM_ROLE_ID'","collection":"directus_files","action":"read","permissions":{},"fields":'$FILES_FIELDS'}'
if [ -z "$FILES_PERMISSION_ID" ]; then
  curl -sS -X POST "$DIRECTUS_URL/permissions" $(auth) -H 'Content-Type: application/json' -d "$FILES_BODY" >/dev/null
else
  curl -sS -X PATCH "$DIRECTUS_URL/permissions/$FILES_PERMISSION_ID" $(auth) -H 'Content-Type: application/json' -d "$FILES_BODY" >/dev/null
fi
for ACTION in create update delete; do
  ID=$(curl -sS "$DIRECTUS_URL/permissions?filter[role][_eq]=$TEAM_ROLE_ID&filter[collection][_eq]=directus_files&filter[action][_eq]=$ACTION" $(auth) | jq -r '.data[0].id // empty')
  BODY='{"role":"'$TEAM_ROLE_ID'","collection":"directus_files","action":"'$ACTION'","permissions":false,"fields":[]}'
  if [ -z "$ID" ]; then
    curl -sS -X POST "$DIRECTUS_URL/permissions" $(auth) -H 'Content-Type: application/json' -d "$BODY" >/dev/null || true
  else
    curl -sS -X PATCH "$DIRECTUS_URL/permissions/$ID" $(auth) -H 'Content-Type: application/json' -d "$BODY" >/dev/null || true
  fi
done

# Create Team user if missing
echo "Ensuring team user exists..."
TEAM_USER_ID=$(curl -sS "$DIRECTUS_URL/users?filter[email][_eq]=$TEAM_USER_EMAIL" $(auth) | jq -r '.data[0].id // empty')
if [ -z "$TEAM_USER_ID" ]; then
  TEAM_USER_ID=$(curl -sS -X POST "$DIRECTUS_URL/users" $(auth) -H 'Content-Type: application/json' -d '{
    "email": "'$TEAM_USER_EMAIL'",
    "password": "'$TEAM_USER_PASSWORD'",
    "role": "'$TEAM_ROLE_ID'",
    "status": "active",
    "first_name": "Team",
    "last_name": "Viewer"
  }' | jq -r '.data.id')
fi

# Create a static API token for the Team role
echo "Ensuring team API token..."
EXISTING_TOKEN=$(curl -sS "$DIRECTUS_URL/access?filter[role][_eq]=$TEAM_ROLE_ID&filter[name][_eq]=TeamFrontend" $(auth) | jq -r '.data[0].token // empty')
if [ -z "$EXISTING_TOKEN" ]; then
  TOKEN=$(curl -sS -X POST "$DIRECTUS_URL/access" $(auth) -H 'Content-Type: application/json' -d '{
    "role": "'$TEAM_ROLE_ID'",
    "name": "TeamFrontend",
    "expires": null
  }' | jq -r '.data.token')
  echo "TEAM_API_TOKEN=$TOKEN"
else
  echo "TEAM_API_TOKEN=$EXISTING_TOKEN"
fi

echo "Bootstrap complete."

