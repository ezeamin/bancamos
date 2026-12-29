#!/usr/bin/env bash
# One-time bootstrap of the GCP project. Idempotent.
# Creates only what Terraform itself needs (base APIs, state bucket) and the budget alert.
#
#   PROJECT_ID=bancamos REGION=us-east1 ./scripts/bootstrap-gcp.sh
#
# Uses the active gcloud account; set CLOUDSDK_CORE_ACCOUNT to pick another one.
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-bancamos}"
REGION="${REGION:-us-east1}"
BUCKET="${BUCKET:-${PROJECT_ID}-tfstate}"
BUDGET_USD="${BUDGET_USD:-5}"

echo "Project: ${PROJECT_ID}  Region: ${REGION}  State bucket: gs://${BUCKET}"

gcloud services enable \
  serviceusage.googleapis.com cloudresourcemanager.googleapis.com iam.googleapis.com \
  iamcredentials.googleapis.com sts.googleapis.com storage.googleapis.com \
  billingbudgets.googleapis.com cloudbilling.googleapis.com \
  --project "${PROJECT_ID}"

if ! gcloud storage buckets describe "gs://${BUCKET}" --project "${PROJECT_ID}" >/dev/null 2>&1; then
  gcloud storage buckets create "gs://${BUCKET}" --project "${PROJECT_ID}" --location "${REGION}" \
    --uniform-bucket-level-access --public-access-prevention
fi
gcloud storage buckets update "gs://${BUCKET}" --project "${PROJECT_ID}" --versioning

# Alerts only: a budget never stops spending. Kept out of Terraform so CI needs no billing access.
BILLING="$(gcloud billing projects describe "${PROJECT_ID}" --format='value(billingAccountName)')"
BILLING="${BILLING#billingAccounts/}"
if [ -z "$(gcloud billing budgets list --billing-account="${BILLING}" --billing-project="${PROJECT_ID}" \
  --filter="displayName='${PROJECT_ID} monthly budget'" --format='value(name)')" ]; then
  gcloud billing budgets create --billing-account="${BILLING}" --billing-project="${PROJECT_ID}" \
    --display-name="${PROJECT_ID} monthly budget" --budget-amount="${BUDGET_USD}" \
    --filter-projects="projects/${PROJECT_ID}" \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0
fi

echo "Done. Next: docs/DEPLOY.md"
