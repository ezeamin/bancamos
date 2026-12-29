resource "google_firestore_database" "default" {
  name                              = "(default)"
  location_id                       = var.region
  type                              = "FIRESTORE_NATIVE"
  delete_protection_state           = "DELETE_PROTECTION_ENABLED"
  point_in_time_recovery_enablement = "POINT_IN_TIME_RECOVERY_DISABLED" # games leave no history
  deletion_policy                   = "ABANDON"

  depends_on = [google_project_service.apis]
}

# Safety net for abandoned rooms. TTL does not cascade, so every subcollection has its own.
resource "google_firestore_field" "ttl" {
  for_each   = toset(["rooms", "players", "votes", "private"])
  database   = google_firestore_database.default.name
  collection = each.value
  field      = "expiresAt"
  ttl_config {}
}

resource "google_firebaserules_ruleset" "firestore" {
  source {
    files {
      name    = "firestore.rules"
      content = file("${path.module}/../firestore.rules")
    }
  }
  lifecycle {
    create_before_destroy = true
  }
  depends_on = [google_firestore_database.default, google_project_service.apis]
}

resource "google_firebaserules_release" "firestore" {
  name         = "cloud.firestore"
  ruleset_name = google_firebaserules_ruleset.firestore.name
}
