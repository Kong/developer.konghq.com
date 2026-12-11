import { test, expect } from "../../fixtures/index.js";

const url = "/plugins/basic-auth/examples/brute-force-protection/";

test.describe(url, () => {
  test.beforeEach(async ({ entityExample }) => {
    await entityExample.goto(url);
  });

  test("renders the konnect-api command", async ({ entityExample }) => {
    await expect.poll(() => entityExample.policy.codeBlocks("konnect-api")).toEqual([
      `curl -X POST https://{region}.api.konghq.com/v2/control-planes/{controlPlaneId}/core-entities/plugins/ \\
    --header "accept: application/json" \\
    --header "Content-Type: application/json" \\
    --header "Authorization: Bearer $KONNECT_TOKEN" \\
    --data '
    {
      "name": "basic-auth",
      "config": {
        "brute_force_protection": {
          "strategy": "redis",
          "redis": {
            "host": "'$REDIS_HOST'",
            "port": 6379,
            "database": 0,
            "timeout": 2000,
            "ssl": false,
            "ssl_verify": false
          }
        }
      }
    }
    '`,
    ]);
  });

  test("renders the admin-api command", async ({ entityExample }) => {
    await expect.poll(() => entityExample.policy.codeBlocks("admin-api")).toEqual([
      `curl -i -X POST http://localhost:8001/plugins/ \\
    --header "Accept: application/json" \\
    --header "Content-Type: application/json" \\
    --data '
    {
      "name": "basic-auth",
      "config": {
        "brute_force_protection": {
          "strategy": "redis",
          "redis": {
            "host": "'$REDIS_HOST'",
            "port": 6379,
            "database": 0,
            "timeout": 2000,
            "ssl": false,
            "ssl_verify": false
          }
        }
      }
    }
    '`,
    ]);
  });

  test("renders the deck file", async ({ entityExample }) => {
    await expect.poll(() => entityExample.policy.codeBlocks("deck")).toEqual([
      `_format_version: "3.0"
plugins:
  - name: basic-auth
    config:
      brute_force_protection:
        strategy: redis
        redis:
          host: \${{ env "DECK_REDIS_HOST" }}
          port: 6379
          database: 0
          timeout: 2000
          ssl: false
          ssl_verify: false`,
    ]);
  });

  test("renders the kic manifest", async ({ entityExample }) => {
    await expect.poll(() => entityExample.policy.codeBlocks("kic")).toEqual([
      `echo "
apiVersion: configuration.konghq.com/v1
kind: KongClusterPlugin
metadata:
  name: basic-auth
  namespace: kong
  annotations:
    kubernetes.io/ingress.class: kong
  labels:
    global: 'true'
config:
  brute_force_protection:
    strategy: redis
    redis:
      host: '$REDIS_HOST'
      port: 6379
      database: 0
      timeout: 2000
      ssl: false
      ssl_verify: false
plugin: basic-auth
" | kubectl apply -f -`,
    ]);
  });

  test("renders the Terraform configuration and declares only the referenced variable", async ({
    entityExample,
  }) => {
    await expect.poll(() => entityExample.policy.codeBlocks("terraform")).toEqual([
      `terraform {
  required_providers {
    konnect = {
      source  = "kong/konnect"
    }
  }
}

provider "konnect" {
  personal_access_token = "$KONNECT_TOKEN"
  server_url            = "https://us.api.konghq.com/"
}`,
      `resource "konnect_gateway_plugin_basic_auth" "my_basic_auth" {
  enabled = true

  config = {

    brute_force_protection = {
      strategy = "redis"

      redis = {
        host = var.redis_host
        port = 6379
        database = 0
        timeout = 2000
        ssl = false
        ssl_verify = false
      }
    }
  }

  control_plane_id = konnect_gateway_control_plane.my_konnect_cp.id
}`,
      `variable "redis_host" {
  type = string
}`,
    ]);
  });

  test("lists the environment variables the config references", async ({ entityExample }) => {
    await expect.poll(() => entityExample.environmentVariableNames()).toEqual(["REDIS_HOST"]);
  });

  test("types the Terraform variables", async ({ entityExample }) => {
    await expect.poll(() => entityExample.policy.variableTypes()).toEqual({ redis_host: "string" });
  });
});
