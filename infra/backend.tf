# The bucket name is passed at init time (it is created by scripts/bootstrap-gcp.sh):
#   terraform init -backend-config="bucket=<project>-tfstate"
terraform {
  backend "gcs" {
    prefix = "bancamos"
  }
}
