---
title: Install {{site.ai_gateway}} on Amazon EC2 with a RHEL image
short_title: Install on Amazon EC2 (RHEL)
content_type: how_to
permalink: /ai-gateway/install/aws-ec2-rhel/
description: Build an Amazon Machine Image with {{site.ai_gateway}} on Red Hat Enterprise Linux using HashiCorp Packer, then launch data plane instances that connect to an {{site.ai_gateway}} in {{site.konnect_short_name}}.
breadcrumbs:
  - /ai-gateway/
products:
  - ai-gateway

works_on:
  - konnect

tools:
  - konnect-api

min_version:
  ai-gateway: '2.3'

entities:
  - ai-data-plane-certificate

tags:
  - install
  - aws
  - data-plane
  - hybrid-mode
  - secrets-management
  - security

tldr:
  q: How do I run {{site.ai_gateway}} data planes on Amazon EC2 from my own RHEL image?
  a: |
    Build the image with the Packer template in this guide, register a data plane certificate on your {{site.ai_gateway}} and store it and its key in AWS Secrets Manager, then launch instances from the image with an instance role that can read the two secrets and user data that runs `kong-ai-gateway-configure` with the {{site.ai_gateway}}'s endpoints and the secret names.

prereqs:
  skip_product: true
  inline:
    - title: "{{site.konnect_short_name}} {{site.ai_gateway}}"
      content: |
        This guide requires an {{site.ai_gateway}} in {{site.konnect_short_name}} with the `hybrid` deployment type. Keep **Minimum supported data plane version** at 2.3 or lower, so these 2.3.3 data planes can run any configuration that the control plane accepts.

        1. Create a [personal access token](/konnect-api/#personal-access-tokens) and export it:
           ```sh
           export KONNECT_TOKEN='YOUR_KONNECT_PAT'
           ```
        1. Export the {{site.ai_gateway}} ID:
           ```sh
           export AI_GATEWAY_ID='YOUR_AI_GATEWAY_ID'
           ```

        The {{site.konnect_short_name}} API examples use the `us` region. If your organization is in another region, replace `us` in the API URLs.
    - title: AWS
      content: |
        This guide requires an AWS account and credentials that can launch and stop instances, create images and snapshots, create temporary key pairs and security groups, and create secrets in AWS Secrets Manager, IAM roles, and instance profiles.
        The build instance needs outbound internet access to download RHEL updates and the {{site.ai_gateway}} package, either from the region's default VPC or from a subnet that you set with `subnet_id`.

        Export the region that you build in:
        ```sh
        export AWS_REGION='us-east-1'
        ```
    - title: Packer
      content: |
        This guide requires [HashiCorp Packer](https://developer.hashicorp.com/packer/install) 1.16.3 or later, the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), `openssl`, `curl`, and `jq`.

faqs:
  - q: How do I change a setting on a running instance?
    a: |
      Set the parameter as a `KONG_` environment variable in a systemd drop-in file, for example `/etc/systemd/system/kong-ai-gateway.service.d/20-settings.conf`, then run `systemctl daemon-reload` and `systemctl restart kong-ai-gateway`.
      An environment variable overrides the value in `/etc/kong/kong.conf`.
      To change the {{site.ai_gateway}} endpoints or the secrets that hold the data plane certificate, run `kong-ai-gateway-configure` again with the new values.
  - q: Why is the {{site.ai_gateway}} service disabled in the Amazon Machine Image?
    a: |
      {{site.ai_gateway}} writes its node ID to `kong.id` in the prefix directory the first time it starts.
      If the service runs before the image is created, every instance launched from that image shares one node ID.
      The image keeps the service disabled, and `kong-ai-gateway-configure` enables and starts it on each instance.
  - q: How do I rotate the data plane certificate?
    a: |
      A registered data plane certificate can't be changed.
      Register the new certificate on the {{site.ai_gateway}}, update both secrets in AWS Secrets Manager, restart `kong-ai-gateway` on each instance so it reads the secrets again, confirm in the node list that every instance has reconnected, then delete the old certificate.
      Deleting a certificate drops every data plane still using it, so register separate certificates for groups of data planes that you want to revoke separately.
  - q: How do I upgrade {{site.ai_gateway}} on EC2 instances built from this image?
    a: |
      Build a new image with a new `kong_version`, then replace the running instances with instances launched from the new image.
      The image locks the {{site.ai_gateway}} package version, so `dnf update` on a running instance doesn't change it.

related_resources:
  - text: "{{site.ai_gateway}} version support policy"
    url: /ai-gateway/version-support-policy/
  - text: "{{site.ai_gateway}} configuration reference"
    url: /ai-gateway/configuration/
  - text: AI Data Plane Certificates
    url: /ai-gateway/entities/ai-data-plane-certificate/
  - text: Secrets management
    url: /gateway/secrets-management/
  - text: Data plane version compatibility
    url: /ai-gateway/data-plane-version-compatibility/
  - text: Install {{site.ai_gateway}} 2.x on-prem using Docker Compose
    url: /ai-gateway/install/docker/

cleanup:
  inline:
    - title: Remove the AWS resources
      content: |
        Terminate the instances that you launched, deregister the images and delete their snapshots, then delete the secrets, the role, and the instance profile.
        The image IDs are in `manifest.json`.
        ```sh
        aws ec2 terminate-instances --instance-ids $INSTANCE_ID
        ```

automated_tests: false
---

An Amazon Machine Image (AMI) for {{site.ai_gateway}} holds everything that's the same on every data plane: the operating system, the {{site.ai_gateway}} package, and a hardened systemd service.
Each instance gets the values that identify its environment when it starts: the {{site.ai_gateway}}'s endpoints, the names of the AWS Secrets Manager secrets that hold its [data plane certificate](/ai-gateway/entities/ai-data-plane-certificate/) and key, and any extra configuration.
{{site.ai_gateway}} reads the certificate and key from AWS Secrets Manager itself, through [vault references](/gateway/secrets-management/) in `kong.conf` and the instance role, so the key is never in the image or in user data.

{% table %}
columns:
  - title: In the image
    key: image
  - title: Set when an instance starts
    key: launch
rows:
  - image: RHEL with current updates, SELinux in enforcing mode, and IMDSv2 required
    launch: The {{site.ai_gateway}}'s configuration and telemetry endpoints
  - image: "{{site.ai_gateway}} at an exact, locked version"
    launch: The names of the secrets that hold the data plane certificate and private key
  - image: The `kong-ai-gateway` systemd service, running as the `kong` user and disabled
    launch: Extra configuration as `KONG_` environment variables
  - image: The `kong-ai-gateway-configure` script
    launch: The node ID, which {{site.ai_gateway}} creates at first start
{% endtable %}

This guide builds an x86_64 image with {{site.ai_gateway}} 2.3.3 from the `ai-gateway-23` package repository for RHEL 9.

## Create the Packer template

The Packer template starts from the latest official RHEL image published by Red Hat, and runs the build scripts on a temporary instance.
The build instance accepts SSH only from the machine that runs Packer, and Packer removes the instance, its key pair, and its security group afterwards.
The image requires IMDSv2, has an encrypted gp3 root volume, and is named and tagged with the {{site.ai_gateway}} version, RHEL version, and architecture.

Create the project directories:

```sh
mkdir -p kong-ai-gateway-ami/packer kong-ai-gateway-ami/scripts kong-ai-gateway-ami/files
cd kong-ai-gateway-ami
```

Create the template:

<!--vale off-->
{% raw %}
```sh
cat <<'FILE' > packer/kong-ai-gateway.pkr.hcl
packer {
  required_version = ">= 1.16.3"
  required_plugins {
    amazon = {
      source  = "github.com/hashicorp/amazon"
      version = "= 1.8.4"
    }
  }
}

locals {
  build_time = formatdate("YYYYMMDDhhmm", timestamp())
  build_date = formatdate("YYYY-MM-DD", timestamp())
  # ai-gateway-23 for 2.3.x
  kong_repo = "ai-gateway-${join("", slice(split(".", var.kong_version), 0, 2))}"

  common_tags = merge({
    "kong:product"      = "kong-ai-gateway"
    "kong:version"      = var.kong_version
    "kong:package-repo" = local.kong_repo
    "os:name"           = "rhel"
    "os:major-version"  = var.rhel_major
    "build:date"        = local.build_date
    "build:tool"        = "packer"
  }, var.tags)

  deprecate_at = var.deprecate_after_days > 0 ? timeadd(timestamp(), "${var.deprecate_after_days * 24}h") : null
}

source "amazon-ebs" "rhel" {
  region       = var.region
  ssh_username = "ec2-user"
  subnet_id    = var.subnet_id

  # The build instance only accepts SSH from the machine running Packer, uses IMDSv2 and a
  # temporary key pair and security group that Packer removes afterwards.
  temporary_security_group_source_public_ip = true
  associate_public_ip_address               = true
  metadata_options {
    http_endpoint               = "enabled"
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  # The image requires IMDSv2 on every instance launched from it.
  imds_support       = "v2.0"
  ena_support        = true
  encrypt_boot       = var.encrypt_boot
  kms_key_id         = var.kms_key_id
  ami_regions        = var.ami_regions
  region_kms_key_ids = var.region_kms_key_ids
  ami_users          = var.ami_users
  ami_org_arns       = var.ami_org_arns
  deprecate_at       = local.deprecate_at

  launch_block_device_mappings {
    device_name           = "/dev/sda1"
    volume_size           = var.volume_size
    volume_type           = "gp3"
    delete_on_termination = true
  }
}

build {
  name = "kong-ai-gateway"

  source "amazon-ebs.rhel" {
    name            = "image"
    instance_type   = var.instance_types[var.architecture]
    ami_name        = "${var.ami_name_prefix}-${var.kong_version}-rhel${var.rhel_major}-${var.architecture}-${local.build_time}"
    ami_description = "Kong AI Gateway ${var.kong_version} data plane on RHEL ${var.rhel_major} (${var.architecture})"
    source_ami_filter {
      filters = {
        name                = replace(var.source_ami_name_filter, "ARCH", var.architecture)
        architecture        = var.architecture
        virtualization-type = "hvm"
        root-device-type    = "ebs"
      }
      owners      = [var.source_ami_owner]
      most_recent = true
    }
    tags = merge(local.common_tags, {
      Name              = "${var.ami_name_prefix}-${var.kong_version}-rhel${var.rhel_major}-${var.architecture}"
      "os:architecture" = var.architecture
      "source:ami-id"   = "{{ .SourceAMI }}"
      "source:ami-name" = "{{ .SourceAMIName }}"
    })
    snapshot_tags = merge(local.common_tags, { "os:architecture" = var.architecture })
    run_tags      = merge(local.common_tags, { Name = "packer-build-${var.ami_name_prefix}-${var.architecture}" })
  }

  provisioner "file" {
    sources = [
      "${path.root}/../files/kong-ai-gateway-configure",
      "${path.root}/../files/10-hardening.conf",
      "${path.root}/../files/kong-ai-gateway.logrotate",
      "${path.root}/../files/kong.conf",
    ]
    destination = "/tmp/"
  }

  provisioner "shell" {
    execute_command = "chmod +x {{ .Path }}; sudo env {{ .Vars }} bash '{{ .Path }}'"
    environment_vars = [
      "KONG_VERSION=${var.kong_version}",
      "KONG_REPO=${local.kong_repo}",
      "RHEL_MAJOR=${var.rhel_major}",
      "OS_UPDATE=${var.os_update}",
    ]
    scripts = [
      "${path.root}/../scripts/install.sh",
      "${path.root}/../scripts/verify.sh",
      "${path.root}/../scripts/cleanup.sh",
    ]
  }

  post-processor "manifest" {
    output     = "${path.root}/../manifest.json"
    strip_path = true
    custom_data = {
      kong_version = var.kong_version
      architecture = var.architecture
    }
  }
}
FILE
```
{% endraw %}
<!--vale on-->

Create the variables file.
Each variable has a default, so you only set the ones that you want to change:

<!--vale off-->
```sh
cat <<'FILE' > packer/variables.pkr.hcl
variable "region" {
  type        = string
  description = "AWS region the image is built in."
  default     = "eu-west-1"
}

variable "kong_version" {
  type        = string
  description = "Kong AI Gateway package version, MAJOR.MINOR.PATCH."
  default     = "2.3.3"

  validation {
    condition     = can(regex("^[0-9]+\\.[0-9]+\\.[0-9]+$", var.kong_version))
    error_message = "The kong_version must look like 2.3.3."
  }
}

variable "rhel_major" {
  type        = string
  description = "RHEL major version of the source image and of the Kong package repository."
  default     = "9"
}

variable "architecture" {
  type        = string
  description = "CPU architecture of the image: x86_64, or arm64 for Graviton instance types."
  default     = "x86_64"

  validation {
    condition     = contains(["x86_64", "arm64"], var.architecture)
    error_message = "The architecture must be x86_64 or arm64."
  }
}

variable "instance_types" {
  type        = map(string)
  description = "Build instance type per architecture."
  default = {
    x86_64 = "t3.medium"
    arm64  = "t4g.medium"
  }
}

variable "source_ami_owner" {
  type        = string
  description = "Owner of the source RHEL images. 309956199498 is Red Hat."
  default     = "309956199498"
}

variable "source_ami_name_filter" {
  type        = string
  description = "Name filter for the source RHEL image. ARCH is replaced with the architecture."
  default     = "RHEL-9.*_HVM-*-ARCH-*"
}

variable "ami_name_prefix" {
  type        = string
  description = "Prefix of the image name. The full name is PREFIX-VERSION-rhelMAJOR-ARCH-TIMESTAMP."
  default     = "kong-ai-gateway"
}

variable "os_update" {
  type        = bool
  description = "Apply all available RHEL updates before installing Kong AI Gateway."
  default     = true
}

variable "volume_size" {
  type        = number
  description = "Root volume size in GiB."
  default     = 20
}

variable "encrypt_boot" {
  type        = bool
  description = "Encrypt the image's snapshots."
  default     = true
}

variable "kms_key_id" {
  type        = string
  description = "KMS key for the snapshots. Empty uses the AWS managed EBS key, which can't be shared with other accounts."
  default     = ""
}

variable "ami_regions" {
  type        = list(string)
  description = "Extra regions to copy the image to."
  default     = []
}

variable "region_kms_key_ids" {
  type        = map(string)
  description = "KMS key per copy region. Required when encrypt_boot is true and the image is copied or shared."
  default     = {}
}

variable "ami_users" {
  type        = list(string)
  description = "AWS account IDs to share the image with."
  default     = []
}

variable "ami_org_arns" {
  type        = list(string)
  description = "AWS Organizations ARNs to share the image with."
  default     = []
}

variable "deprecate_after_days" {
  type        = number
  description = "Mark the image deprecated this many days after the build. 0 means never."
  default     = 0
}

variable "subnet_id" {
  type        = string
  description = "Subnet for the build instance. Empty uses the default VPC."
  default     = ""
}

variable "tags" {
  type        = map(string)
  description = "Extra tags for the image, its snapshots and the build instance (for example Owner, CostCenter)."
  default     = {}
}
FILE
```
<!--vale on-->

{% table %}
columns:
  - title: Variable
    key: variable
  - title: Description
    key: description
rows:
  - variable: "`kong_version`"
    description: "{{site.ai_gateway}} version. The package repository is derived from it, for example `ai-gateway-23` for 2.3.x."
  - variable: "`encrypt_boot` and `kms_key_id`"
    description: Snapshot encryption. To copy or share the image with other accounts, use a customer managed KMS key.
{% endtable %}

## Create the build scripts

The build runs three scripts on the build instance: one to install {{site.ai_gateway}}, one to check the result, and one to clean up.

Create the install script.
The install script applies RHEL updates, adds the {{site.ai_gateway}} package repository with package and repository signature checks, installs the exact {{site.ai_gateway}} version and locks it, and installs the service settings:

<!--vale off-->
```sh
cat <<'FILE' > scripts/install.sh
#!/usr/bin/env bash
# Installs one pinned Kong AI Gateway version from Kong's package repository.
# Runs as root during the image build. Inputs: KONG_VERSION, KONG_REPO, RHEL_MAJOR, OS_UPDATE.
set -euo pipefail
: "${KONG_VERSION:?}" "${KONG_REPO:?}" "${RHEL_MAJOR:?}" "${OS_UPDATE:=true}"

echo "== waiting for cloud-init"
cloud-init status --wait >/dev/null || true

if [ "$OS_UPDATE" = "true" ]; then
  echo "== applying RHEL updates"
  dnf -y -q update
fi

echo "== adding the Kong package repository ($KONG_REPO, el/$RHEL_MAJOR)"
# The same repository definition Kong's setup script installs, written directly so nothing is piped to a shell.
curl -1sSfL "https://packages.konghq.com/public/${KONG_REPO}/config.rpm.txt?distro=el&codename=${RHEL_MAJOR}&version=${RHEL_MAJOR}" \
  -o "/etc/yum.repos.d/kong-${KONG_REPO}.repo"
# Fail the build if the repository is unreachable, and leave the source-package repository off.
sed -i 's/^skip_if_unavailable=1/skip_if_unavailable=0/' "/etc/yum.repos.d/kong-${KONG_REPO}.repo"
dnf config-manager --set-disabled "kong-${KONG_REPO}-source" >/dev/null

echo "== installing kong-ai-gateway-${KONG_VERSION} (package and repository signatures checked)"
dnf -y -q install "kong-ai-gateway-${KONG_VERSION}"

echo "== locking the version so a later 'dnf update' doesn't change it"
dnf -y -q install 'dnf-command(versionlock)'
dnf versionlock add -q kong-ai-gateway

echo "== installing the boot-time configuration helper"
install -m 0755 -o root -g root /tmp/kong-ai-gateway-configure /usr/local/sbin/kong-ai-gateway-configure

echo "== running the service as the kong user, hardened (systemd drop-in)"
id kong >/dev/null || { echo "the package did not create the kong user"; exit 1; }
install -d -m 0755 /etc/systemd/system/kong-ai-gateway.service.d
install -m 0644 /tmp/10-hardening.conf /etc/systemd/system/kong-ai-gateway.service.d/10-hardening.conf
install -m 0644 /tmp/kong-ai-gateway.logrotate /etc/logrotate.d/kong-ai-gateway
# Static data plane settings; per-gateway settings are added at launch by the helper.
install -d -m 0755 /etc/kong
install -m 0640 -o root -g kong /tmp/kong.conf /etc/kong/kong.conf
systemctl daemon-reload
rm -f /tmp/kong-ai-gateway-configure /tmp/10-hardening.conf /tmp/kong-ai-gateway.logrotate /tmp/kong.conf

echo "== labelling the log folder for SELinux, so logrotate can rotate the logs"
# Under /var/lib the logs would carry var_lib_t, which logrotate (logrotate_t) cannot rename.
# This rule says what the label should be; the service applies it at each start (restorecon in the
# drop-in), because the folder is created at first start, after the build. New log files inherit it.
dnf -y -q install policycoreutils-python-utils
semanage fcontext -a -t var_log_t '/var/lib/kong-ai-gateway/logs(/.*)?'

# The service is left disabled: kong-ai-gateway-configure enables and starts it once the
# instance has its Konnect endpoints and certificate.
systemctl disable kong-ai-gateway >/dev/null 2>&1 || true
FILE
```
<!--vale on-->

Create the verification script.
The build fails if any check in the verification script fails:

<!--vale off-->
```sh
cat <<'FILE' > scripts/verify.sh
#!/usr/bin/env bash
# Checks the image before it is saved. Any failure stops the build.
set -euo pipefail
: "${KONG_VERSION:?}"
fail() { echo "FAIL: $*"; exit 1; }

echo "== verifying the image"
rpm -q "kong-ai-gateway-${KONG_VERSION}" || fail "kong-ai-gateway-${KONG_VERSION} is not installed"
v="$(/usr/local/bin/kong version 2>/dev/null | tr -d '\r')"
echo "kong version: $v"
grep -q "${KONG_VERSION}" <<<"$v" || fail "kong version reports '$v', expected ${KONG_VERSION}"
grep -q kong-ai-gateway <<<"$(dnf versionlock list 2>/dev/null)" || fail "kong-ai-gateway is not version-locked"
[ -x /usr/local/sbin/kong-ai-gateway-configure ] || fail "configuration helper missing"
[ "$(systemctl is-enabled kong-ai-gateway 2>/dev/null || true)" = "disabled" ] || fail "service must be disabled in the image"
[ "$(systemctl is-active kong-ai-gateway 2>/dev/null || true)" != "active" ] || fail "service must not have run during the build"
[ ! -e /usr/local/kong/kong.id ] && [ ! -e /var/lib/kong-ai-gateway/kong.id ] || fail "a kong.id exists; every instance would share one node ID"
[ "$(systemctl show -p User --value kong-ai-gateway)" = "kong" ] || fail "service does not run as the kong user"
[ "$(systemctl show -p NoNewPrivileges --value kong-ai-gateway)" = "yes" ] || fail "hardening drop-in not applied"
[ "$(systemctl show -p ProtectSystem --value kong-ai-gateway)" = "strict" ] || fail "service must see the system as read-only"
[ "$(getenforce)" = "Enforcing" ] || fail "SELinux is $(getenforce), expected Enforcing"
[ "$(stat -c %U:%G:%a /etc/kong/kong.conf)" = "root:kong:640" ] || fail "/etc/kong/kong.conf must be root:kong 0640"
grep -q '^role = data_plane$' /etc/kong/kong.conf || fail "static settings missing from /etc/kong/kong.conf"
! grep -q '^cluster_control_plane' /etc/kong/kong.conf || fail "per-gateway settings must not be baked into the image"
[ ! -e /etc/kong/cluster.key ] || fail "a data plane key is baked into the image"
[ "$(systemctl show -p ProtectHome --value kong-ai-gateway)" = "tmpfs" ] || fail "home directories must be hidden from the service"
! grep -q '^cluster_cert' /etc/kong/kong.conf || fail "the data plane certificate is set at launch, not in the image"
[ "$(matchpathcon -n /var/lib/kong-ai-gateway/logs/error.log | cut -d: -f3)" = "var_log_t" ] || fail "the SELinux log label rule for the log folder is missing, so logrotate cannot rotate the logs"
grep -q restorecon <<<"$(systemctl show -p ExecStartPre kong-ai-gateway)" || fail "the service does not apply the log folder label at start"
echo "verify: all checks passed"
FILE
```
<!--vale on-->

Create the cleanup script.
The cleanup script removes the SSH host keys, machine ID, cloud-init state, logs, and the build's SSH key, so each instance starts with its own identity:

<!--vale off-->
```sh
cat <<'FILE' > scripts/cleanup.sh
#!/usr/bin/env bash
# Removes build-time state so every instance starts with its own identity.
set -euo pipefail

echo "== cleaning the image"
dnf clean all -q
rm -rf /var/cache/dnf/*
# Node identity: Kong writes kong.id at first start; never ship one.
rm -f /usr/local/kong/kong.id
rm -rf /var/lib/kong-ai-gateway
# Host identity: regenerated at first boot.
rm -f /etc/ssh/ssh_host_*
truncate -s 0 /etc/machine-id
# cloud-init state, logs and shell history from the build.
cloud-init clean --logs --seed
find /var/log -type f \( -name '*.log' -o -name 'messages' -o -name 'secure' -o -name 'cron' \) -exec truncate -s 0 {} +
rm -f /root/.bash_history /home/ec2-user/.bash_history
# The build's temporary SSH key; cloud-init installs the instance's own key at first boot.
rm -f /home/ec2-user/.ssh/authorized_keys /root/.ssh/authorized_keys
sync
FILE
```
<!--vale on-->

## Create the service settings

The `kong-ai-gateway` service from the {{site.ai_gateway}} package runs as `root`.
A systemd drop-in file runs the service as the unprivileged `kong` user instead, moves the writable [prefix directory](/ai-gateway/configuration/#prefix) to `/var/lib/kong-ai-gateway`, and restricts what the service can access.
The service can write only to the prefix directory: the rest of the file system, including the {{site.ai_gateway}} package files, is read-only to it.

Create the drop-in file:

<!--vale off-->
```sh
cat <<'FILE' > files/10-hardening.conf
# kong-ai-gateway.service drop-in, installed by the image build.
# Runs Kong as the unprivileged kong user with a writable prefix under /var/lib, and limits
# what the service can see and do. Listeners must use ports above 1024 (the defaults do).
[Service]
User=kong
Group=kong
UMask=0027

# Writable state (generated nginx config, node ID, PID, sockets, logs). Everything else,
# including the package files under /usr/local, is read-only to the service (ProtectSystem).
StateDirectory=kong-ai-gateway
StateDirectoryMode=0750
Environment=KONG_PREFIX=/var/lib/kong-ai-gateway
ExecStartPre=
ExecStartPre=/usr/local/bin/kong prepare -p /var/lib/kong-ai-gateway
# Give the log folder its SELinux log label (rule set at build time) so logrotate can rotate the logs.
# Runs as root (+); kong prepare creates the folder under /var/lib, where it would get var_lib_t.
ExecStartPre=+/usr/sbin/restorecon -R /var/lib/kong-ai-gateway/logs
ExecStart=
ExecStart=/usr/local/openresty/nginx/sbin/nginx -p /var/lib/kong-ai-gateway -c nginx.conf
ExecReload=
ExecReload=/usr/local/bin/kong prepare -p /var/lib/kong-ai-gateway
ExecReload=/usr/local/openresty/nginx/sbin/nginx -p /var/lib/kong-ai-gateway -c nginx.conf -s reload

# No privileges to gain or keep.
NoNewPrivileges=yes
CapabilityBoundingSet=
AmbientCapabilities=
RestrictSUIDSGID=yes

# Read-only system, private /tmp and /dev, home directories replaced by an empty tmpfs.
# ProtectHome=yes stops Kong from starting (the SAML plugin fails to load its XML catalog
# at init); tmpfs hides the same directories and Kong starts.
ProtectSystem=strict
ProtectHome=tmpfs
PrivateTmp=yes
PrivateDevices=yes

# Kernel and host settings out of reach.
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectKernelLogs=yes
ProtectControlGroups=yes
ProtectClock=yes
ProtectHostname=yes
RestrictRealtime=yes
RestrictNamespaces=yes
LockPersonality=yes
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6 AF_NETLINK
FILE
```
<!--vale on-->

Create the log rotation configuration for the new prefix directory.
The logs rotate daily, and 14 days are kept.
When SELinux is enforcing, `logrotate` can rename files only if they carry the log label, so the install script sets that label for the log directory and the service applies it at each start.

<!--vale off-->
```sh
cat <<'FILE' > files/kong-ai-gateway.logrotate
/var/lib/kong-ai-gateway/logs/*.log {
  su kong kong
  rotate 14
  daily
  missingok
  compress
  delaycompress
  notifempty
  sharedscripts
  postrotate
    # Signal the main process that systemd tracks, not a PID from a file the kong user can write
    /usr/bin/systemctl kill -s USR1 --kill-who=main kong-ai-gateway.service || true
  endscript
}
FILE
```
<!--vale on-->

Create the data plane settings that are the same for every instance.
The image includes them in `/etc/kong/kong.conf`:

<!--vale off-->
```sh
cat <<'FILE' > files/kong.conf
# Kong AI Gateway data plane settings baked into this image.
# They are the same for every instance. Settings that differ per AI Gateway
# (control plane and telemetry hosts, data plane certificate and key) are added at
# launch by kong-ai-gateway-configure in the managed block at the end of this file.
# Any setting can also be overridden with a KONG_<SETTING> environment variable
# in a systemd drop-in, for example
# /etc/systemd/system/kong-ai-gateway.service.d/20-settings.conf.
prefix = /var/lib/kong-ai-gateway
admin_listen = off
role = data_plane
database = off
konnect_mode = on
cluster_mtls = pki
lua_ssl_trusted_certificate = system
FILE
```
<!--vale on-->

The settings that differ for each {{site.ai_gateway}}, the control plane and telemetry endpoints and the data plane certificate and key, aren't part of the image.
Each instance gets them at launch.

Create the `kong-ai-gateway-configure` script.
Each instance runs `kong-ai-gateway-configure` at launch to add the endpoints and the vault references to the two secrets to `/etc/kong/kong.conf`, then start the service.
You can run it again with new values to change the endpoints or the secrets:

<!--vale off-->
```sh
cat <<'FILE' > files/kong-ai-gateway-configure
#!/usr/bin/env bash
# kong-ai-gateway-configure: connects this instance to an AI Gateway in Konnect.
#
#   kong-ai-gateway-configure --control-plane HOST --telemetry HOST --cert-secret NAME --key-secret NAME
#   kong-ai-gateway-configure --control-plane HOST --telemetry HOST --cert FILE --key FILE
#
# HOST values are the AI Gateway's configuration and telemetry endpoints without https://.
# --cert-secret/--key-secret: AWS Secrets Manager secret names (no '/') holding the PEM text of the
#   data plane certificate and key. Kong AI Gateway reads them itself at each start, with the
#   instance role, through {vault://aws/NAME} references.
# --cert/--key: certificate and key files, installed in /etc/kong.
# Writes the per-gateway settings into a managed block at the end of /etc/kong/kong.conf (the
# image's static settings above it are kept), then enables and (re)starts kong-ai-gateway.
# Safe to run again with new values.
set -euo pipefail

usage() { sed -n '2,14p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }
cp_host="" tp_host="" cert="" key="" cert_secret="" key_secret=""
while [ $# -gt 0 ]; do
  case "$1" in
    --control-plane) cp_host="${2:?}"; shift 2 ;;
    --telemetry) tp_host="${2:?}"; shift 2 ;;
    --cert) cert="${2:?}"; shift 2 ;;
    --key) key="${2:?}"; shift 2 ;;
    --cert-secret) cert_secret="${2:?}"; shift 2 ;;
    --key-secret) key_secret="${2:?}"; shift 2 ;;
    -h|--help) usage 0 ;;
    *) echo "unknown argument: $1"; usage 1 ;;
  esac
done
[ -n "$cp_host" ] && [ -n "$tp_host" ] || usage 1
cp_host="${cp_host#https://}"; cp_host="${cp_host%/}"
tp_host="${tp_host#https://}"; tp_host="${tp_host%/}"

conf=/etc/kong/kong.conf
[ -f "$conf" ] || { echo "$conf missing: expected the image's static settings"; exit 1; }

if [ -n "$cert_secret" ] && [ -n "$key_secret" ]; then
  # A '/' would make Kong read the last part of the name as a JSON key.
  case "$cert_secret$key_secret" in */*) echo "secret names must not contain '/'"; exit 1 ;; esac
  token=$(curl -sS -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 60')
  region=$(curl -sS -H "X-aws-ec2-metadata-token: $token" http://169.254.169.254/latest/meta-data/placement/region)
  settings="vault_aws_region = ${region}
cluster_cert = {vault://aws/${cert_secret}}
cluster_cert_key = {vault://aws/${key_secret}}"
  rm -f /etc/kong/cluster.crt /etc/kong/cluster.key
elif [ -r "$cert" ] && [ -r "$key" ]; then
  install -d -m 0755 /etc/kong
  install -m 0644 -o root -g root "$cert" /etc/kong/cluster.crt
  # Readable by the kong group (the service), not by other users.
  install -m 0640 -o root -g kong "$key" /etc/kong/cluster.key
  settings="cluster_cert = /etc/kong/cluster.crt
cluster_cert_key = /etc/kong/cluster.key"
else
  usage 1
fi

umask 027
begin="# BEGIN kong-ai-gateway-configure (managed, rewritten on each run)"
finish="# END kong-ai-gateway-configure"
tmp=$(mktemp /etc/kong/.kong.conf.XXXXXX)
awk -v b="$begin" -v e="$finish" '$0==b{skip=1;next} $0==e{skip=0;next} !skip' "$conf" > "$tmp"
cat >> "$tmp" <<EOF
$begin
cluster_control_plane = ${cp_host}:443
cluster_server_name = ${cp_host}
cluster_telemetry_endpoint = ${tp_host}:443
cluster_telemetry_server_name = ${tp_host}
${settings}
$finish
EOF
mv -f "$tmp" "$conf"
chown root:kong "$conf"; chmod 0640 "$conf"

# The service start checks the configuration (kong prepare). A failed start stops this script.
systemctl enable kong-ai-gateway
systemctl restart kong-ai-gateway
systemctl is-active kong-ai-gateway
FILE
```
<!--vale on-->

## Build the image

Initialize Packer, which installs the Amazon plugin version pinned in the template:

```sh
packer init packer/
```

Build the image:

```sh
packer build -var "region=$AWS_REGION" -var "kong_version=2.3.3" packer/
```

Packer writes the image ID for each region to `manifest.json`.
Export the image ID for your region:

```sh
export AMI_ID=$(jq -r '.builds[-1].artifact_id' manifest.json | tr ',' '\n' \
  | awk -F: -v r="$AWS_REGION" '$1 == r {print $2}')
```

## Register a data plane certificate

The following steps connect instances launched from the image to an {{site.ai_gateway}}.
Run them first with one instance to confirm that a new image works end to end, then use the same steps for every data plane.
The certificate, the secrets, and the instance role are created once per {{site.ai_gateway}}.

{:.info}
> The commands in the following steps show each step and are suited to a quick test of a new image.
> In production, we recommend running the same steps from your own tooling and deployment pipelines.

An {{site.ai_gateway}} accepts a data plane only if the data plane presents a registered [data plane certificate](/ai-gateway/entities/ai-data-plane-certificate/).

Create a certificate and key:

```sh
umask 077
openssl req -x509 -newkey rsa:2048 -nodes -days 365 \
  -subj "/CN=ai-gateway-dp" -keyout cluster.key -out cluster.crt
```

Register the certificate on the {{site.ai_gateway}} using the [`/v1/ai-gateways/{aiGatewayId}/data-plane-certificates` endpoint](/api/konnect/ai-gateway/).
Only the certificate is sent to {{site.konnect_short_name}}:

```sh
curl -s --fail-with-body -X POST "https://us.api.konghq.com/v1/ai-gateways/$AI_GATEWAY_ID/data-plane-certificates" \
  --header "Authorization: Bearer $KONNECT_TOKEN" \
  --header "Content-Type: application/json" \
  --data "$(jq -n --rawfile cert cluster.crt '{cert: $cert, title: "ec2-data-planes"}')"
```

## Store the certificate and key in AWS Secrets Manager

Each instance reads the certificate and key from AWS Secrets Manager when {{site.ai_gateway}} starts.
Store each one as a plain-text secret that holds only the PEM text, then remove the local key once both secrets exist:

```sh
CERT_SECRET_ARN=$(aws secretsmanager create-secret --name ai-gateway-dp-cluster-crt \
  --secret-string file://cluster.crt --query ARN --output text) &&
KEY_SECRET_ARN=$(aws secretsmanager create-secret --name ai-gateway-dp-cluster-key \
  --secret-string file://cluster.key --query ARN --output text) &&
rm cluster.key
```

{:.info}
> Don't use `/` in the secret names.
> In a vault reference, a `/` separates the secret name from a key inside a JSON secret, and the helper accepts only names without `/`.

## Create the instance role

Create an IAM role that EC2 instances can assume, allow it to read only the two secrets, and attach it to an instance profile:

```sh
aws iam create-role --role-name ai-gateway-dp --assume-role-policy-document \
  '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"ec2.amazonaws.com"},"Action":"sts:AssumeRole"}]}'
aws iam put-role-policy --role-name ai-gateway-dp --policy-name read-dp-certificate \
  --policy-document "$(jq -n --arg c "$CERT_SECRET_ARN" --arg k "$KEY_SECRET_ARN" \
  '{Version: "2012-10-17", Statement: [{Effect: "Allow", Action: "secretsmanager:GetSecretValue", Resource: [$c, $k]}]}')"
aws iam create-instance-profile --instance-profile-name ai-gateway-dp
aws iam add-role-to-instance-profile --instance-profile-name ai-gateway-dp --role-name ai-gateway-dp
```

If the secrets are encrypted with a customer managed KMS key, the role also needs `kms:Decrypt` on that key.

## Get the {{site.ai_gateway}} endpoints

Each data plane connects to the {{site.ai_gateway}}'s configuration and telemetry endpoints.
Export the endpoints from the {{site.ai_gateway}}, without the `https://` scheme:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID
status_code: 200
capture:
  - variable: ENDPOINTS
    jq: ".endpoints"
{% endkonnect_api_request %}
<!--vale on-->

```sh
export CONTROL_PLANE_HOST=$(jq -r '.configuration' <<<"$ENDPOINTS" | sed 's#https://##')
export TELEMETRY_HOST=$(jq -r '.telemetry' <<<"$ENDPOINTS" | sed 's#https://##')
```

## Launch an instance

EC2 user data runs once, when an instance first starts.
The following user data sets extra configuration as `KONG_` environment variables in a systemd drop-in file, and runs `kong-ai-gateway-configure` with the endpoints and the secret names.
It doesn't contain a certificate or a key:

```sh
cat <<EOF > user-data.sh
#!/bin/bash
set -euo pipefail
mkdir -p /etc/systemd/system/kong-ai-gateway.service.d
cat > /etc/systemd/system/kong-ai-gateway.service.d/20-settings.conf <<'ENV'
[Service]
Environment="KONG_STATUS_LISTEN=0.0.0.0:8100"
Environment="KONG_CLUSTER_DP_LABELS=deployment:ec2,os:rhel9"
ENV
systemctl daemon-reload
/usr/local/sbin/kong-ai-gateway-configure \\
  --control-plane "$CONTROL_PLANE_HOST" --telemetry "$TELEMETRY_HOST" \\
  --cert-secret ai-gateway-dp-cluster-crt --key-secret ai-gateway-dp-cluster-key
EOF
```

`kong-ai-gateway-configure` adds these settings to `/etc/kong/kong.conf`, with the region taken from the instance metadata:

```
cluster_control_plane = CONFIGURATION_HOST:443
cluster_server_name = CONFIGURATION_HOST
cluster_telemetry_endpoint = TELEMETRY_HOST:443
cluster_telemetry_server_name = TELEMETRY_HOST
vault_aws_region = REGION
cluster_cert = {vault://aws/ai-gateway-dp-cluster-crt}
cluster_cert_key = {vault://aws/ai-gateway-dp-cluster-key}
```

{{site.ai_gateway}} reads both secrets with the instance role's credentials each time the service starts or reloads.

`KONG_STATUS_LISTEN` enables the [status API](/ai-gateway/configuration/#status-listen) on port `8100` for load balancer health checks.
Set any other [configuration parameter](/ai-gateway/configuration/) the same way: capitalized, prefixed with `KONG_`, in the drop-in file.

Export the subnet and security group for your data planes:

```sh
export SUBNET_ID='YOUR_SUBNET_ID'
export SECURITY_GROUP_ID='YOUR_SECURITY_GROUP_ID'
```

Launch an instance from the image with the instance profile:

```sh
export INSTANCE_ID=$(aws ec2 run-instances --image-id "$AMI_ID" --instance-type t3.small \
  --iam-instance-profile Name=ai-gateway-dp \
  --subnet-id "$SUBNET_ID" --security-group-ids "$SECURITY_GROUP_ID" \
  --user-data file://user-data.sh --query 'Instances[0].InstanceId' --output text)
```

{:.info}
> A new instance profile can take a few seconds before EC2 accepts it.
> If `run-instances` reports `Invalid IAM Instance Profile name`, run it again after a few seconds.

The instance needs outbound HTTPS access to the {{site.ai_gateway}}'s endpoints, to AWS Secrets Manager, and to the model providers and MCP servers that your {{site.ai_gateway}} uses.
In the security group, allow inbound traffic to the proxy ports and the status port from your load balancer only.
We recommend that clients reach the data planes over HTTPS only: either the load balancer forwards to port `8443`, or it terminates TLS and forwards to port `8000` inside the VPC.
Keep port `22` closed; instances launched without a key pair don't need SSH.

## Validate

List the {{site.ai_gateway}}'s data plane nodes using the [`/v1/ai-gateways/{aiGatewayId}/nodes` endpoint](/api/konnect/ai-gateway/).
The instance appears as a node with version 2.3.3 within a few minutes of starting:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/nodes
status_code: 200
{% endkonnect_api_request %}
<!--vale on-->

The status API listens on port `8100` on all interfaces, so the load balancer health check and hosts in the VPC that the security group allows can check that the instance is ready:

```sh
PRIVATE_IP=$(aws ec2 describe-instances --instance-ids "$INSTANCE_ID" \
  --query 'Reservations[0].Instances[0].PrivateIpAddress' --output text)
curl -i "http://$PRIVATE_IP:8100/status/ready"
```

If the node doesn't appear, read the service log with `journalctl -u kong-ai-gateway`, using your organization's way to access instances.
If {{site.ai_gateway}} can't read a secret, the service doesn't start, and the log shows `failed loading key from {vault://aws/NAME}` without the AWS error.
Check the secret name, the region, and the role's policy.
