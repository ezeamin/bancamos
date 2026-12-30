# Deploy and infrastructure

Region `us-east1`, project `bancamos`. Everything is sized for the free tier: Cloud Run scales from 0, Firestore, Artifact Registry with cleanup, and a USD 5 budget alert.

## Day to day

- Push to `main` → **Deploy**: CI, image, cards copied to Firestore, Cloud Run, smoke test.
- Push to `main` touching `infra/**` or `firestore.rules` → **Infra**: plans and applies, without asking.
- Pull requests only run CI. They never get cloud credentials.

The deploy does not update security rules. If a change needs both, both workflows run on their own, in no particular order.

## Test mode

Simulated players and made-up cards, to try the game with one phone. While it is on, everybody who opens the app gets it.

```bash
gh variable set DEBUG_GAME -b true && gh workflow run deploy.yml   # on
gh variable delete DEBUG_GAME && gh workflow run deploy.yml        # off
```

## How often each card is banked

Firestore keeps private totals in the `stats` collection. See them in the console or with:

```bash
GCP_PROJECT_ID=bancamos GOOGLE_OAUTH_ACCESS_TOKEN="$(gcloud auth print-access-token)" pnpm stats
```

The `games` collection logs each game: start, end, host (name and IP address) and players' names. It is personal data: only the project's owner can read it, and it never expires by itself. Print it with `pnpm games` and the same two variables.

Totals follow the text of the card: if you reword it, it starts again from zero.

## From scratch

```bash
export CLOUDSDK_CORE_ACCOUNT=<account> CLOUDSDK_CORE_PROJECT=bancamos
scripts/bootstrap-gcp.sh                     # APIs, state bucket, budget
cd infra
cp terraform.tfvars.example terraform.tfvars
export GOOGLE_OAUTH_ACCESS_TOKEN="$(gcloud auth print-access-token)"
terraform init -backend-config="bucket=bancamos-tfstate"
terraform apply
```

Let the GitHub Terraform account use the state bucket. Terraform does not manage this binding, because it would need permission over its own bucket's policy:

```bash
gcloud storage buckets add-iam-policy-binding gs://bancamos-tfstate \
  --member="serviceAccount:$(terraform output -raw terraform_sa)" --role=roles/storage.objectAdmin
```

Then, in GitHub, create the `production` environment, limited to the `main` branch, and these repository variables. Both workflows stay inert until `WIF_PROVIDER` exists.

| Variable         | Value                           |
| ---------------- | ------------------------------- |
| `GCP_PROJECT_ID` | `bancamos`                      |
| `GCP_REGION`     | `us-east1`                      |
| `SERVICE_NAME`   | `bancamos`                      |
| `WIF_PROVIDER`   | terraform output `wif_provider` |
| `DEPLOYER_SA`    | terraform output `deployer_sa`  |
| `TERRAFORM_SA`   | terraform output `terraform_sa` |

The only secret is `ACCESS_CODE`, the 4 digits that let someone create a room: `gh secret set ACCESS_CODE`, then run `deploy.yml` again. Five wrong tries lock a device for 2 hours, and every five more for a day; to free one, delete its document in the `locks` collection. A right code is remembered on that device for 5 days, even if the secret changes meanwhile; deleting `locks` makes everyone enter it again. For the rest, GitHub signs in with Workload Identity Federation. The web API key is public by design and restricted to the app's addresses and the APIs it needs.

## Roll back

```bash
gcloud run revisions list --service bancamos --region us-east1
gcloud run services update-traffic bancamos --region us-east1 --to-revisions <revision>=100
```

The next deploy keeps that pin; go back to normal with `--to-latest`.
