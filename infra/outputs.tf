output "service_url" {
  description = "Public URL of the app."
  value       = local.service_url
}

output "wif_provider" {
  description = "GitHub variable WIF_PROVIDER."
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "deployer_sa" {
  description = "GitHub variable DEPLOYER_SA."
  value       = google_service_account.gh_deployer.email
}

output "terraform_sa" {
  description = "GitHub variable TERRAFORM_SA."
  value       = google_service_account.gh_terraform.email
}
