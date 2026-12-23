# Choose Terraform and the Scaleway provider, and store state in a private bucket.
# Why: compatible tools and shared, protected state make workflow runs repeatable.
terraform {
  required_version = ">= 1.10.0, < 2.0.0"

  required_providers {
    scaleway = {
      source  = "scaleway/scaleway"
      version = "~> 2.0"
    }
  }

  # The bucket is created separately; the lock prevents concurrent state changes.
  # Why: GitHub runners are temporary, and simultaneous changes could corrupt state.
  backend "s3" {
    key                         = "vector-search-demo/terraform.tfstate"
    region                      = "fr-par"
    endpoints                   = { s3 = "https://s3.fr-par.scw.cloud" }
    use_path_style              = true
    use_lockfile                = true
    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
  }
}

# Create resources in the Paris region and its first availability zone.
# Why: the VM, public IP, and firewall need a consistent deployment location.
provider "scaleway" {
  region = "fr-par"
  zone   = "fr-par-1"
}

# Let the operator choose an instance with enough CPU and memory.
# Why: both databases and the embedding models run on the same VM.
variable "instance_type" {
  description = "Scaleway x86 instance type with enough memory for both databases."
  type        = string
}

# Deploy one exact commit from the public repository.
# Why: the VM should run the same code that the workflow checked.
variable "app_revision" {
  description = "Git commit to deploy from the public repository."
  type        = string

  validation {
    condition     = can(regex("^[0-9a-f]{40}$", var.app_revision))
    error_message = "app_revision must be a full lowercase Git commit SHA."
  }
}

# Deploy the exact image built and pushed by the workflow.
# Why: a digest identifies immutable image content, unlike a mutable tag.
variable "image_reference" {
  description = "Private Scaleway registry image pinned to a SHA-256 digest."
  type        = string

  validation {
    condition     = can(regex("^rg\\.fr-par\\.scw\\.cloud/[a-z0-9][a-z0-9._-]*/vector-search@sha256:[a-f0-9]{64}$", var.image_reference))
    error_message = "image_reference must be a digest-pinned vector-search image in the Paris Scaleway registry."
  }
}

# Reserve the public IP address used to reach Swagger.
# Why: the VM needs a publicly reachable address without requiring a domain.
resource "scaleway_instance_ip" "demo" {}

# Allow public HTTP on port 3000; block other incoming connections.
# Why: Swagger and the API need access, but database and SSH ports should stay closed.
resource "scaleway_instance_security_group" "demo" {
  name                    = "vector-search-demo"
  inbound_default_policy  = "drop"
  outbound_default_policy = "accept"

  inbound_rule {
    action   = "accept"
    port     = 3000
    ip_range = "0.0.0.0/0"
  }
}

# Create the Ubuntu VM, attach its IP and firewall, and allocate its root disk.
# Why: the demo needs one machine to run Docker, the API, and both databases.
resource "scaleway_instance_server" "demo" {
  name              = "vector-search-demo"
  type              = var.instance_type
  image             = "ubuntu_noble"
  ip_id             = scaleway_instance_ip.demo.id
  security_group_id = scaleway_instance_security_group.demo.id

  # The disk and its database data are deleted when the VM is destroyed.
  # Why: cleanup should remove demo data and stop root-disk charges.
  root_volume {
    size_in_gb            = 50
    delete_on_termination = true
  }

  # On first boot, install Docker and start the reviewed image using cloud-init.
  # Why: the VM needs the same Compose configuration and image as the deployment.
  user_data = {
    cloud-init = "#cloud-config\n${yamlencode({
      package_update = true
      packages       = ["ca-certificates", "curl", "docker.io", "docker-compose-v2"]
      write_files = [
        {
          path        = "/usr/local/sbin/vector-search-bootstrap"
          permissions = "0755"
          content     = templatefile("${path.module}/bootstrap.sh.tftpl", { image_reference = var.image_reference })
        },
        {
          path        = "/opt/vector-search/deploy/docker-compose.yml"
          permissions = "0644"
          content     = file("${path.module}/../../deploy/docker-compose.yml")
        }
      ]
      runcmd = [["/usr/local/sbin/vector-search-bootstrap"]]
    })}"
  }
}

# Show the address needed to open Swagger.
# Why: the deployment workflow uses it to find the running API.
output "public_ip" {
  value = scaleway_instance_ip.demo.address
}

# Record the deployed commit so a later run cannot silently replace it.
# Why: the deployment workflow compares this value before updating an existing VM.
output "app_revision" {
  value = var.app_revision
}

# Record the exact deployed image.
# Why: later deployments must not silently change the image on an existing VM.
output "image_reference" {
  value = var.image_reference
}

# Expose the VM identifier to the protected deployment workflow.
# Why: the workflow needs to deliver and remove the temporary registry credential.
output "server_id" {
  value = trimprefix(scaleway_instance_server.demo.id, "fr-par-1/")
}
