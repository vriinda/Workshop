#!/bin/sh
set -e

# Wait for MinIO to be ready
echo "Waiting for MinIO..."
until /usr/bin/mc alias set minio http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" 2>/dev/null; do
  sleep 2
done

echo "Creating bucket: $MINIO_BUCKET"
/usr/bin/mc mb --ignore-existing minio/"$MINIO_BUCKET"

echo "Setting bucket policy to private"
/usr/bin/mc anonymous set none minio/"$MINIO_BUCKET"

echo "MinIO bucket initialization complete"

