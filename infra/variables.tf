variable "project_id" {
  description = "GCP project id."
  type        = string
}

variable "region" {
  description = "Region for Cloud Run, Artifact Registry and Firestore."
  type        = string
  default     = "us-east1"
}

variable "github_repo" {
  description = "GitHub repository allowed to deploy, as owner/name."
  type        = string
}

variable "service_name" {
  description = "Cloud Run service name."
  type        = string
  default     = "bancamos"
}

variable "debug_game" {
  description = "Test mode: simulated players and made-up cards. Comes from the GitHub variable DEBUG_GAME."
  type        = string
  default     = "false"
}

variable "github_subject" {
  description = "Repository as GitHub signs it: owner@id/repo@id. See `gh api repos/<owner>/<repo>/actions/oidc/customization/sub`."
  type        = string
  default     = "ezeamin@82628932/bancamos@1515942316"
}
