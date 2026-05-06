#!/usr/bin/env bash
# deploy.sh — Deploy rcb-backend and rcb-frontend to Google Cloud Run
#
# Usage:
#   ./deploy.sh [PROJECT_ID] [GEMINI_API_KEY] [REGION]
#
# Example:
#   ./deploy.sh my-gcp-project AIzaSy... us-central1

set -euo pipefail

PROJECT_ID="${1:-$(gcloud config get-value project)}"
GEMINI_API_KEY="${2:?Error: GEMINI_API_KEY required as second argument}"
REGION="${3:-us-central1}"
REPO="rcb"
REGISTRY="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO}"
BACKEND_SERVICE="rcb-backend"
FRONTEND_SERVICE="rcb-frontend"
SECRET_KEY="$(openssl rand -hex 32)"

echo "==> Deploying to project: ${PROJECT_ID}  region: ${REGION}"

# Enable required APIs
echo "==> Enabling required APIs..."
gcloud services enable \
    run.googleapis.com \
    artifactregistry.googleapis.com \
    cloudbuild.googleapis.com \
    --project="${PROJECT_ID}"

# Ensure Artifact Registry repo exists
echo "==> Ensuring Artifact Registry repository '${REPO}' exists..."
gcloud artifacts repositories describe "${REPO}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" &>/dev/null || \
gcloud artifacts repositories create "${REPO}" \
    --project="${PROJECT_ID}" \
    --location="${REGION}" \
    --repository-format=docker \
    --description="RCB Coaching Simulator images"

# Configure docker auth
gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet

# Build & deploy backend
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
    --set-env-vars="GEMINI_API_KEY=${GEMINI_API_KEY},SECRET_KEY=${SECRET_KEY},DATABASE_URL=sqlite:///./rcb_simulator.db"

BACKEND_URL=$(gcloud run services describe "${BACKEND_SERVICE}" \
    --project="${PROJECT_ID}" \
    --region="${REGION}" \
    --platform=managed \
    --format="value(status.url)")

echo "==> Backend deployed at: ${BACKEND_URL}"

# Build frontend with backend URL baked in
echo "==> Building frontend image (VITE_API_URL=${BACKEND_URL})..."
gcloud builds submit ./frontend \
    --project="${PROJECT_ID}" \
    --substitutions="_REGION=${REGION},_PROJECT_ID=${PROJECT_ID},_VITE_API_URL=${BACKEND_URL}" \
    --config=cloudbuild.yaml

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

echo ""
echo "============================================================"
echo "  Deployment complete!"
echo "------------------------------------------------------------"
echo "  Backend  : ${BACKEND_URL}"
echo "  Frontend : ${FRONTEND_URL}"
echo "============================================================"
