# Scaleway demo deployment

![Scaleway demo architecture](scaleway-demo-architecture.svg)

This is a temporary **demo** on one VM, not production.

1. GitHub Actions builds the API image and pushes it to a private registry.
2. Terraform creates the VM, public IP, firewall and disk.
3. The VM pulls that exact image and starts Docker Compose.

The databases start empty. Data survives restarts.

**Costs:** the VM, IP, disk, state bucket and stored images can all cost money.

**Dataset license:**
[CC BY-NC-SA 4.0](https://www.kaggle.com/datasets/datafiniti/consumer-reviews-of-amazon-products).
Check its terms before use.

## Local checks

These checks do not create anything in Scaleway.

### Check Terraform

Install [Terraform](https://developer.hashicorp.com/terraform/install) 1.10 or
newer, but below 2.0. On macOS with Homebrew:

```sh
brew install hashicorp/tap/terraform
```

Then run from the repository root:

```sh
terraform -chdir=infra/scaleway fmt -check
terraform -chdir=infra/scaleway init -backend=false -lockfile=readonly
terraform -chdir=infra/scaleway validate
```

You need internet access, but no Scaleway keys. These commands check only format and
syntax. They do not prove that a deployment will work. Use the GitHub workflow for
the real plan: it also protects an existing VM from being replaced.

### Check the Docker image

See [Local setup 2: test the Docker image](local-docker-image.md).

## 1. Prepare Scaleway

1. **Project:** create a separate project. Note the project and organization IDs.
2. **State bucket:** create a **private** Object Storage bucket in `fr-par`. Turn on
   versioning. Terraform keeps its state here.
3. **Registry:** open **Container Registry → Create namespace**. Create a
   **private** namespace in `fr-par`. Note its name, not the full address.
4. **Key for GitHub:** create an IAM application with these permissions, for this
   project only. Then create an API key and save both parts.
   - `InstancesFullAccess`
   - `BlockStorageFullAccess`
   - `ObjectStorageFullAccess`
   - `ContainerRegistryFullAccess`
5. **Key for the VM:** create a **second** IAM application with only
   `ContainerRegistryReadOnly`, for this project only. Create an API key that
   expires soon after your test. Save the secret key.
6. **VM type:** choose an **x86** type available in `fr-par-1`. It needs enough RAM
   for two databases and the models. Check the price and your quota. The disk is
   50 GB.

The GitHub key can manage everything in the project, not only this demo. More
details: [Scaleway Terraform provider](https://registry.terraform.io/providers/scaleway/scaleway/latest/docs).

## 2. Configure GitHub

A GitHub _environment_ holds secrets and the rules for using them. Both workflows
use one named `scaleway-demo`.

**Create it before the first run and before adding keys.** Otherwise GitHub creates
one without rules, and later runs would use your keys without asking you.

1. In the repository, open **Settings → Environments → New environment**.
2. Name it exactly `scaleway-demo`.
3. Tick **Required reviewers** and add yourself.
4. Leave **Prevent self-review** unticked, or you cannot approve your own runs.
5. Under **Deployment branches and tags**, choose **Selected branches and tags**
   and add `main`.
6. Click **Save protection rules**.

Then add the settings below on the same page. Do not use general repository
secrets: the approval does not protect them.

Add these **environment secrets**:

| Secret                  | Value                                     |
| ----------------------- | ----------------------------------------- |
| `SCW_ACCESS_KEY`        | Actions application access key            |
| `SCW_SECRET_KEY`        | Actions application secret key            |
| `SCW_REGISTRY_PULL_KEY` | Separate read-only application secret key |

Add these **environment variables**:

| Variable                 | Value                           |
| ------------------------ | ------------------------------- |
| `SCW_PROJECT_ID`         | Scaleway project ID             |
| `SCW_ORGANIZATION_ID`    | Scaleway organization ID        |
| `SCW_STATE_BUCKET`       | Private bucket name             |
| `SCW_INSTANCE_TYPE`      | Your selected x86 instance type |
| `SCW_REGISTRY_NAMESPACE` | Private registry namespace name |

## 3. Deploy

Deployment is **manual only**. Merging does not deploy anything. You can run the
workflows only after they are merged to `main`.

1. Open **Actions → Deploy Scaleway demo → Run workflow** and choose `main`. Lint
   and e2e tests run first.
2. **Approve the plan job.** It builds, pushes and tests the image, then shows what
   Terraform would create.
3. Read **Plan infrastructure** in the log.
4. **Approve the apply job** if the plan is correct. It creates the VM. VM costs
   start here.
5. Wait for the API. The log shows the Swagger address.

Jobs cannot use the keys until you approve them. Never approve code you do not
trust.

**The API is public, with no login or encryption. Anyone can load data and use its
resources.** Do not use real credentials or private data. The database and SSH ports
are closed.

### If the API does not start

The log shows why each attempt failed. GitHub cannot read logs inside the VM, so
check the VM's console in Scaleway.

To look inside with SSH:

1. Add your SSH key to the Scaleway project.
2. Temporarily open port 22 for your IP only.
3. Check `/var/log/cloud-init-output.log`.
4. Run `docker compose -f /opt/vector-search/deploy/docker-compose.yml logs`.

### How the VM gets the registry key

The workflow passes the read-only key through the VM's metadata. The key is never in
the image or the Terraform state. The VM deletes it before starting the app, and the
workflow also tries to remove it.

While it is there, VM admins and anyone with access to the VM's metadata can read it.

- **If the run is cancelled or the removal fails:** revoke the key and clean up.
- **Before the next deployment:** create a new key and update the GitHub secret.

### Optional: private access

This demo does not set this up. To make the API private:

1. Allow SSH from your IP only.
2. Bind the API to `127.0.0.1` on the VM.
3. Close port 3000 in the Scaleway firewall.
4. Run `ssh -L 3000:127.0.0.1:3000 root@VM_IP`. It works like
   `kubectl port-forward`: the API opens on your own port 3000.

## 4. Load data in Swagger

1. Call `POST /setup/mongodb` or `POST /setup/cassandra`.
2. Copy the returned `id`.
3. Check progress with `GET /setup/{database}/{taskId}`.

This downloads one large Kaggle CSV and can take a long time.

- Only one setup runs at a time.
- The database must be empty.
- The status is lost if the API restarts.
- A failed load can leave some data. Check the logs and clean up before you retry.
- After MongoDB setup finishes, the newest reviews may take a moment to appear in
  search.

These endpoints work only with `ENABLE_DATASET_SETUP=true`. The demo sets it.

## 5. Clean up

1. Cancel or reject any waiting deployment.
2. Open **Actions → Clean up Scaleway demo → Run workflow** and choose `main`.
3. Approve the plan job and read **Plan cleanup** in the log.
4. Approve the apply job.

**This deletes the VM, IP, disk and all database data.** It does **not** delete the
images, registry namespace or state bucket.

Then finish by hand:

1. Check the Scaleway console for anything that still costs money.
2. Delete the images: open **Container Registry**, your namespace, then
   `vector-search`. Failed runs can leave images too.
3. Remove the GitHub secrets and revoke both API keys.
4. Delete the state bucket and all its versions. It can still hold old plans.

Keep the keys and the state bucket until cleanup succeeds, even if the deployment
failed.

### Run again

- To retry, choose **Re-run all jobs**, not only the failed ones.
- To deploy another commit or image, clean up first. The workflow will not replace a
  running demo, because that would delete its data.

## GCP comparison

| Scaleway demo         | Similar GCP concept                 |
| --------------------- | ----------------------------------- |
| Instance              | Compute Engine VM                   |
| Container Registry    | Artifact Registry Docker repository |
| Object Storage bucket | Cloud Storage bucket                |
| IAM application + key | Service account + key               |
| Cloud-init            | VM startup configuration            |

These are similar, not identical. A GCP VM can use an attached service account. This
demo passes a temporary key to the VM instead.
