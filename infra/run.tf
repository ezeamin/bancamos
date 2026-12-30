resource "google_cloud_run_v2_service" "app" {
  name                = var.service_name
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false

  template {
    service_account = google_service_account.runtime.email

    # Cost guardrails: scale to zero, never more than two instances.
    scaling {
      min_instance_count = 0
      max_instance_count = 2
    }
    max_instance_request_concurrency = 80
    timeout                          = "30s"

    containers {
      # Replaced by every deploy (see lifecycle.ignore_changes). Placeholder until the first deploy.
      image = "us-docker.pkg.dev/cloudrun/container/hello"

      ports {
        container_port = 8080
      }

      resources {
        limits = {
          cpu    = "1"
          memory = "512Mi"
        }
        cpu_idle          = true # CPU only while serving requests (request-based billing)
        startup_cpu_boost = true
      }

      # Handed to the browser at runtime. The key is public by design (see firebase.tf).
      dynamic "env" {
        for_each = {
          GCP_PROJECT_ID   = var.project_id
          FIREBASE_API_KEY = google_apikeys_key.web.key_string
          DEBUG_GAME       = var.debug_game # deploy.yml sets the same value
        }
        content {
          name  = env.key
          value = env.value
        }
      }

      # TCP probe so the placeholder image (no /api/health) also starts.
      startup_probe {
        tcp_socket {
          port = 8080
        }
        period_seconds    = 2
        failure_threshold = 15
      }
    }
  }

  lifecycle {
    ignore_changes = [
      template[0].containers[0].image,
      template[0].containers[0].env, # deploy.yml adds ACCESS_CODE, which must stay out of the state
      template[0].labels,
      client,
      client_version,
    ]
  }

  depends_on = [google_project_service.apis, google_project_iam_member.runtime]
}

# Public at the network level: every action verifies the guest's Firebase token.
resource "google_cloud_run_v2_service_iam_member" "public" {
  name     = google_cloud_run_v2_service.app.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}
