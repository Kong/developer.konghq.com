import { test, expect } from "../../fixtures/index.js";

const url = "/ai-gateway/policies/ai-sanitizer/examples/hide-sanitized-items-from-logs/";

test.describe(url, () => {
  test.beforeEach(async ({ entityExample }) => {
    await entityExample.goto(url);
  });

  test("sends the numeric port bare in the konnect-api body", async ({ entityExample }) => {
    await expect.poll(() => entityExample.policy.codeBlocks("konnect-api")).toEqual([
      `curl -X POST https://{region}.api.konghq.com/v1/ai-gateways/{AIGatewayId}/policies \\
    --header "accept: application/json" \\
    --header "Content-Type: application/json" \\
    --header "Authorization: Bearer $KONNECT_TOKEN" \\
    --data '
    {
      "name": "hide-sanitized-items-from-logs",
      "display_name": "Hide sanitized items from logs",
      "type": "ai-sanitizer",
      "enabled": true,
      "config": {
        "anonymize": [
          "phone"
        ],
        "port": '$SANITIZER_SERVICE_PORT',
        "host": "'$SANITIZER_SERVICE_HOST'",
        "redact_type": "synthetic",
        "stop_on_error": true,
        "recover_redacted": false,
        "skip_logging_sanitized_items": true
      },
      "global": false
    }
    '`,
    ]);
  });

  test("types the port as number and the host as string in Terraform", async ({ entityExample }) => {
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
      `resource "konnect_ai_gateway_policy" "my_policy" {
  name = "hide-sanitized-items-from-logs"
  display_name = "Hide sanitized items from logs"
  type = "ai-sanitizer"
  enabled = true
  global = false
  config = jsonencode({
    anonymize = ["phone"]
    port = var.sanitizer_service_port
    host = var.sanitizer_service_host
    redact_type = "synthetic"
    stop_on_error = true
    recover_redacted = false
    skip_logging_sanitized_items = true
  })


  gateway_id = konnect_ai_gateway.my_ai_gateway.id
}`,
      `variable "sanitizer_service_host" {
  type = string
}
variable "sanitizer_service_port" {
  type = number
}`,
    ]);
  });

  test("reads the port from an environment variable in kongctl", async ({ entityExample }) => {
    await expect.poll(() => entityExample.policy.codeBlocks("kongctl")).toEqual([
      `ai_gateway_policies:
  - ref: hide-sanitized-items-from-logs
    ai_gateway: !lookup {id: !env AI_GATEWAY_ID}
    name: hide-sanitized-items-from-logs
    display_name: Hide sanitized items from logs
    type: ai-sanitizer
    enabled: true
    config:
      anonymize:
      - phone
      port: !env SANITIZER_SERVICE_PORT
      host: !env SANITIZER_SERVICE_HOST
      redact_type: synthetic
      stop_on_error: true
      recover_redacted: false
      skip_logging_sanitized_items: true
    global: false`,
    ]);
  });

  test("lists the environment variables the config references", async ({ entityExample }) => {
    await expect
      .poll(() => entityExample.environmentVariableNames())
      .toEqual(["SANITIZER_SERVICE_HOST", "SANITIZER_SERVICE_PORT"]);
  });

  test("types the Terraform variables", async ({ entityExample }) => {
    await expect
      .poll(() => entityExample.policy.variableTypes())
      .toEqual({ sanitizer_service_host: "string", sanitizer_service_port: "number" });
  });
});
