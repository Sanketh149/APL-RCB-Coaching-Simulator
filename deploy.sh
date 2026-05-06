#!/usr/bin/env bash
# deploy.sh — Deploy rcb-backend and rcb-frontend to Google Cloud Run
#
# Usage:
#   ./deploy.sh [PROJECT_ID] [REGION]
#
# Defaults:
#   PROJECT_ID  — current gcloud project
#   REGION      — us-central1
#
# Required secrets (stored in Secret Manager):
#   GEMINI_API_KEY, SECRET_KEY, DATABASE_URL
#
# Example:
#   ./deploy.sh my-gcp-project us-central1

set -euo pipefail

# ── Configuration ─────────────────────────────────────────────────────────────
PROJECT_ID="${1:-$(gcloud config get-value project)}"
REGION="${2:-us-central1}"
REPO="rcb"
REGISTRY="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO}"
BACKEND_SERVICE="rcb-backend"
FRONTEND_SERVICE="rcb-frontend"

echo "==> Deploying to project: ${PROJECT_ID}  region: ${REGION}"

# ── Ensure Artifact Registry repo exists ─────────────────────────────────────
echo "==> Ensuring Artifact Registry repository '${REPO}' exists..."
gcloud artifacts repositories describe "${REPO}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" &>/dev/null || \
gcloud artifacts repositories create "${REPO}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" \
    --repository-format=docker \
    --description="RCB Coaching Simulator images"

# ── Build & push images via Cloud Build ──────────────────────────────────────
echo "==> Building backend image..."
gcloud builds submit ./backend \
    --project="${PROJECT_ID}" \
    --tag="${REGISTRY}/${BACKEND_SERVICE}:latest"

echo "==> Deploying backend to Cloud Run..."
gcloud run deploy "${BACKEND_SERVICE}" \
    --project="${PROJECT_ID}" \
    --image="${REGISTRY}/${BACKEND_SERVICE}:latest" \
    --region="${REGION}" \
    --platform=managed \
    --allow-unauthenticated \
    --port=8080 \
    --memory=1Gi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=10 \
    --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest,SECRET_KEY=SECRET_KEY:latest,DATABASE_URL=DATABASE_URL:latest"

# Capture the backend URL for use as the frontend's API URL
BACKEND_URL=$(gcloud run services describe "${BACKEND_SERVICE}" \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --platform=managed \
    --format="value(status.url)")

echo "==> Backend deployed at: ${BACKEND_URL}"

# ── Build frontend image with baked-in API URL ────────────────────────────────
echo "==> Building frontend image (VITE_API_URL=${BACKEND_URL})..."
gcloud builds submit ./frontend \
    --project="${PROJECT_ID}" \
    --tag="${REGISTRY}/${FRONTEND_SERVICE}:latest" \
    --substitutions="_VITE_API_URL=${BACKEND_URL}" \
    --config=- <<'CLOUDBUILD'
steps:
  - name: "gcr.io/cloud-builders/docker"
    args:
      - build
      - --tag
      - "$_IMAGE"
      - --build-arg
      - "VITE_API_URL=${_VITE_API_URL}"
      - .
images:
  - "$_IMAGE"
CLOUDBUILD

# Note: the heredoc above passes _IMAGE implicitly; use the explicit approach below
# if the inline config doesn't suit your Cloud Build setup:
#
#   gcloud builds submit ./frontend \
#       --project="${PROJECT_ID}" \
#       --config=cloudbuild.yaml \
#       --substitutions="_REGION=${REGION},_PROJECT_ID=${PROJECT_ID},_VITE_API_URL=${BACKEND_URL}"

echo "==> Deploying frontend to Cloud Run..."
gcloud run deploy "${FRONTEND_SERVICE}" \
    --project="${PROJECT_ID}" \
    --image="${REGISTRY}/${FRONTEND_SERVICE}:latest" \
    --region="${REGION}" \
    --platform=managed \
    --allow-unauthenticated \
    --port=8080 \
    --memory=256Mi \
    --cpu=1 \
    --min-instances=0 \
    --max-instances=10

FRONTEND_URL=$(gcloud run services describe "${FRONTEND_SERVICE}" \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --platform=managed \
    --format="value(status.url)")

echo "==> Frontend deployed at: ${FRONTEND_URL}"

# ── Summary ───────────────────────────────────────────────────────────────────
echo ""
echo "============================================================"
echo "  Deployment complete!"
echo "------------------------------------------------------------"
echo "  Backend  : ${BACKEND_URL}"
echo "  Frontend : ${FRONTEND_URL}"
echo "============================================================"
