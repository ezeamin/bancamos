resource "google_service_account" "runtime" {
  account_id   = "bancamos-runtime"
  display_name = "Bancamos Cloud Run runtime"
  depends_on   = [google_project_service.apis]
}

resource "google_service_account" "gh_deployer" {
  account_id   = "gh-deployer"
  display_name = "GitHub Actions: build and deploy"
  depends_on   = [google_project_service.apis]
}

resource "google_service_account" "gh_terraform" {
  account_id   = "gh-terraform"
  display_name = "GitHub Actions: terraform apply"
  depends_on   = [google_project_service.apis]
}

# --- runtime ---
resource "google_project_iam_member" "runtime" {
  for_each = toset(["roles/datastore.user", "roles/logging.logWriter"])
  project  = var.project_id
  role     = each.value
  member   = "serviceAccount:${google_service_account.runtime.email}"
}

# --- deployer: push images, seed the cards, deploy the service, act as the runtime SA ---
resource "google_artifact_registry_repository_iam_member" "deployer_writer" {
  location   = google_artifact_registry_repository.app.location
  repository = google_artifact_registry_repository.app.name
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${google_service_account.gh_deployer.email}"
}

resource "google_project_iam_member" "deployer_seed" {
  project = var.project_id
  role    = "roles/datastore.user"
  member  = "serviceAccount:${google_service_account.gh_deployer.email}"
}

resource "google_cloud_run_v2_service_iam_member" "deployer_developer" {
  name     = google_cloud_run_v2_service.app.name
  location = google_cloud_run_v2_service.app.location
  role     = "roles/run.developer"
  member   = "serviceAccount:${google_service_account.gh_deployer.email}"
}

resource "google_service_account_iam_member" "deployer_acts_as_runtime" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.gh_deployer.email}"
}

# --- terraform runner (only reachable from jobs on main in the `production` environment, see wif.tf) ---
resource "google_project_iam_member" "terraform" {
  for_each = toset([
    "roles/run.admin",
    "roles/artifactregistry.admin",
    "roles/datastore.owner",
    "roles/serviceusage.apiKeysAdmin",
    "roles/firebaserules.admin",
    "roles/identityplatform.admin",
    "roles/iam.serviceAccountAdmin",
    "roles/iam.serviceAccountUser",
    "roles/iam.workloadIdentityPoolAdmin",
    "roles/resourcemanager.projectIamAdmin",
    "roles/serviceusage.serviceUsageAdmin",
    "roles/viewer",
  ])
  project = var.project_id
  role    = each.value
  member  = "serviceAccount:${google_service_account.gh_terraform.email}"
}
