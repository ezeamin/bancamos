# Guests only: Identity Platform (Firebase Auth's backend) with anonymous accounts, deleted
# automatically after 30 days. It needs no Firebase project, so there are no manual console steps.
resource "google_identity_platform_config" "auth" {
  project                    = var.project_id
  autodelete_anonymous_users = true
  authorized_domains         = ["localhost", local.service_host]

  sign_in {
    allow_duplicate_emails = false
    anonymous {
      enabled = true
    }
  }

  depends_on = [google_project_service.apis]
}

# The key phones use. It is public by design, so it only works from our site and for these APIs.
resource "google_apikeys_key" "web" {
  name         = "bancamos-web"
  display_name = "Bancamos web"

  restrictions {
    browser_key_restrictions {
      allowed_referrers = ["${local.service_url}/*"]
    }
    dynamic "api_targets" {
      for_each = toset([
        "identitytoolkit.googleapis.com",
        "securetoken.googleapis.com",
        "firestore.googleapis.com",
      ])
      content {
        service = api_targets.value
      }
    }
  }

  depends_on = [google_project_service.apis]
}
