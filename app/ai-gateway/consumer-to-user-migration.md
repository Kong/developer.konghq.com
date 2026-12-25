---
title: "Migrate {{site.ai_gateway}} AI Consumers to users and agents"

description: "Move {{site.ai_gateway}} callers from AI Consumers to users and agents backed by {{site.identity}} principals, without changing the API key any client sends."

content_type: reference
layout: reference

products:
  - ai-gateway

works_on:
  - konnect

tools:
  - kongctl

min_version:
  ai-gateway: '2.3'

tags:
  - ai
  - migration

breadcrumbs:
  - /ai-gateway/

related_resources:
  - text: "{{site.identity}} principals"
    url: /identity/principals/
  - text: "{{site.identity}} directories"
    url: /identity/directories/
  - text: "AI Access Management concepts"
    url: /ai-access-management/concepts/
  - text: "AI Consumers"
    url: /ai-gateway/entities/ai-consumer/
  - text: "AI Auth Strategies"
    url: /ai-gateway/entities/ai-auth-strategy/
  - text: "AI Models"
    url: /ai-gateway/entities/ai-model/
  - text: "AI Agents"
    url: /ai-gateway/entities/ai-agent/
  - text: "AI Policy conditions"
    url: /ai-gateway/conditions/
  - text: "Configure dynamic Policy config with CEL in {{site.ai_gateway}}"
    url: /ai-gateway/configure-dynamic-plugin-config-with-cel/
---

Migrating to users and agents moves each {{site.ai_gateway}} caller from an [AI Consumer](/ai-gateway/entities/ai-consumer/) to a [{{site.identity}} principal](/identity/principals/) stored in a [directory](/identity/directories/), without changing the API key or token the client sends.

For each AI Consumer, you create a principal, import its key or add an OIDC identity, link the two, switch authentication, and delete the AI Consumer once nothing uses it.
This migration applies to {{site.ai_gateway}} 2.3 or later in {{site.konnect_short_name}}, where callers authenticate as AI Consumers with an API key or [OpenID Connect (OIDC)](/ai-gateway/openid-connect/).
AI Consumers stay supported, so you can pause between any two steps.

What changes for you:

- **Clients:** Nothing. They send the same key or token to the same place.
- **Identity:** Each caller becomes a user or agent in your directory, visible in AI Access Management.
- **Policy:** [AI Policies](/ai-gateway/entities/ai-policy/) scoped to AI Consumers or [AI Consumer Groups](/ai-gateway/entities/ai-consumer-group/) use conditions on principal metadata instead. Update the metadata, and the Policies stay as they are.

Linking a [principal](/identity/principals/#principal-entity-mapping) to its AI Consumer makes every step before the last one in the migration reversible.
When a principal is linked to an AI Consumer through a `control_plane_consumer` identity, the gateway loads that AI Consumer into the request context as if it had authenticated directly.
Policies, ACLs, AI Consumer Group membership, and per-Consumer analytics keep working while the principal does the authenticating.

In the migration, you'll build the principal side alongside the AI Consumer side, prove it works, switch traffic, move policy across, then remove the link.
Work in cohorts rather than all at once: a low-risk team or one AI Model first, then the rest.

The following diagram shows the eight steps in three phases:

<!--vale off-->
{% mermaid %}
flowchart LR
  subgraph Prepare
    direction LR
    S1["1. Inventory"] --> S2["2. Verify keys"] --> S3["3. Create principals"] --> S4["4. Verify principals"]
  end
  subgraph Switch
    direction LR
    S5["5. Cut over"] --> S6["6. Move policy"]
  end
  subgraph Retire
    direction LR
    S7["7. Unlink and soak"] --> S8["8. Delete (can't be undone)"]
  end
  S4 --> S5
  S6 --> S7
{% endmermaid %}
<!--vale on-->

Steps 1 to 4 don't change production traffic.
Policy changes in step 6 apply per Policy, and unlinking in step 7 applies per cohort.

## Prerequisites

{:.warning}
> **Before you start, confirm you hold the plaintext of every API key in use.**
> {{site.konnect_short_name}} doesn't return an AI Consumer's key after it's created, and {{site.identity}} stores only one-way hashes of imported keys.
> Typical sources are the secret store behind your [`kongctl`](/kongctl/) or Terraform configuration (`!secret` references), a secrets manager, or the systems your clients read keys from.
> If some keys exist only in client applications, talk to your Kong account team before you start: those callers need new keys.

Before migrating, make sure you have the following:

- An {{site.ai_gateway}} 2.3 or later control plane and data planes that authenticate callers with AI Consumers.
- A {{site.konnect_short_name}} [Personal Access Token (PAT) or System Account Access Token](/konnect-api/#konnect-api-authentication) with permission to manage the {{site.ai_gateway}} control plane and the {{site.identity}} directory.
- A {{site.identity}} directory that accepts your {{site.ai_gateway}}. The directory needs `allow_all_control_planes: true`, or your gateway listed in `allowed_control_planes` (32 maximum). An org gets one directory per region. See [Directories](/identity/directories/).
- The plaintext of every API key you want to keep, and a place to read it from, such as a secrets manager.
- The [`kongctl` CLI](/kongctl/), to export AI Consumers.
- Read [Principals](/identity/principals/) and [AI Access Management concepts](/ai-access-management/concepts/).

## Step 1: Inventory and pre-flight

Step 1 collects what later steps need and checks for blockers.
Nothing in this step changes configuration.

Export your AI Consumers, their credentials and group memberships, and AI Consumer Groups:

```sh
kongctl dump declarative --resources=ai_gateways --include-child-resources --filter-name "$AI_GATEWAY_NAME" --output-file ai-gateway-dump.yaml
```

The dump includes credential metadata, but not key values.
It also doesn't record your migration decisions, so confirm the following for each AI Consumer.

- **All callers:** Decide whether the AI Consumer becomes a user (a person) or an agent (software, including shared team keys).
- **API key callers:** Confirm where the plaintext key is stored, such as a secrets manager path or an environment variable name, and the credential's name and TTL. Never write the key itself into a file you create.
- **OIDC callers:** Find the issuer and the claim that your OpenID Connect auth strategy maps. The AI Consumer's `custom_id` is the value of that claim. OIDC callers don't have keys to collect.

List the [AI Models](/ai-gateway/entities/ai-model/), [AI Agents](/ai-gateway/entities/ai-agent/), and [AI MCP Servers](/ai-gateway/entities/ai-mcp-server/) with their `access` blocks, which you change in step 5.
Then list the [AI Policies](/ai-gateway/entities/ai-policy/) that reference AI Consumers or AI Consumer Groups, which you change in step 6.

### Pre-flight checks

Resolve every item in the following list before step 2:

- **Within directory limits.** The default is 100,000 principals per directory and 100 lookups per second that bypass the cache. Note your caller count and your data plane node count. Together they size your cutover waves in step 5. See [Directory limitations](/identity/directories/#directory-limitations).
- **Configuration changes are made in your configuration files.** If `kongctl` or Terraform manages your {{site.ai_gateway}}, make every change in those files. Otherwise the next apply reverts it.
- **Idle AI Consumers are flagged.** Check {{site.konnect_short_name}} [Explorer](/observability/explorer/) for AI Consumers without traffic in 30 days. Delete those instead of migrating them.

For API key callers only, resolve the following:

- **Every key has a plaintext source.** Any credential without a stored plaintext source can't move transparently. Plan a key rotation for that caller instead.
- **No duplicate keys.** API keys must be unique within a {{site.identity}} directory. Compare your keys, for example by SHA-256 hash so you don't handle plaintext. The same key for the same caller on two {{site.ai_gateway}} control planes is fine: one principal, one key, two AI Consumer links. If two different callers share a key, rotate one of the two keys first.
- **Five keys or fewer per caller.** A principal holds up to 5 credentials of each type and 10 identities. See [Principal limitations](/identity/principals/#principal-limitations). Consolidate any AI Consumer that has more.

Run everything that touches plaintext keys from a locked-down host, with shell history and request logging turned off.

## Step 2: Verify the keys you hold (API key auth)

Step 2 applies to API key callers.
Only keys are imported, so only keys need to be verified.
Check OIDC callers in step 4.

Prove every plaintext key authenticates as the AI Consumer you expect, before you import anything.
A stale or mislabeled key that you import onto a principal fails only at cutover, which is the worst time to find it.
This step doesn't change production traffic, so there's nothing to roll back.

Check each key against a throwaway AI Agent that echoes request headers.
Your existing [Key Auth strategy](/ai-gateway/entities/ai-auth-strategy/) authenticates the request and adds `X-Consumer-*` headers upstream, so the echo shows which AI Consumer the key resolved to.
No LLM is called, so it doesn't incur token costs.

Configure the check agent with the following constraints:

- Confirm that `hide_credentials` is `true` on the strategy first (it's the default). Otherwise your keys are forwarded to the echo service.
- Don't attach ACLs or Policies to the AI Agent.
- Use a route path that no AI Model, AI Agent, or AI MCP Server already uses.
- If your data planes can't reach `httpbin.konghq.com`, or your policy forbids sending headers to a public service, set `config.url` to an internal echo service instead.

### Read the results

The following table lists each result, what it means, and the fix:

{% table %}
columns:
  - title: Result
    key: result
  - title: Meaning
    key: meaning
  - title: Fix
    key: fix
rows:
  - result: "`200`, name matches"
    meaning: "The key is current and belongs to that AI Consumer."
    fix: "None."
  - result: "`200`, different name"
    meaning: "The key is valid, but your records have it on the wrong AI Consumer."
    fix: "Correct your records, then check that key again."
  - result: "`401`"
    meaning: "The gateway doesn't recognize this key. It was probably rotated, or it's a different credential."
    fix: "Find the current key. If nobody has it, plan a rotation for that caller."
  - result: "`403` or `429`"
    meaning: "A global AI Policy (an ACL or rate limit) acted on the request."
    fix: "Exclude the check agent from that Policy, or check again later."
{% endtable %}

Move on only when every key passes.
Each check counts as one request in that AI Consumer's analytics.

## Step 3: Create principals

Create one principal per AI Consumer, import its keys, and link the two.
Traffic still authenticates through the AI Consumer until step 5, so this step can't break anything.
To roll back, delete the principals.

All calls go to the {{site.identity}} API in your directory's region, where `$DIRECTORY_ID` is the ID of the directory you're migrating into.

### Determine if you need to create users or agents

The principal's `type` field is set when you create the principal, and you can't change it afterward.
Choose the type that matches the AI Consumer:

- **User:** The AI Consumer represents one person. Users appear in AI Access Management, can join groups, and can have spend limits applied to them. See [AI Access Management concepts](/ai-access-management/concepts/).
- **Agent:** The AI Consumer represents software, such as a service, a pipeline, a coding agent, or a key shared by a team. A shared team key stays one agent for now. Giving each person their own user and key is a separate project, after this migration.

### Create the principal with its metadata

Create a principal for each AI Consumer using the `/v2/directories/{directoryId}/principals` endpoint.
The `metadata` block stores the attributes that step 6 Policies read:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  display_name: $CONSUMER_NAME
  description: Migrated from AI Consumer $CONSUMER_NAME
  type: agent
  metadata:
    legacy_consumer_id: $CONSUMER_ID
    legacy_consumer_name: $CONSUMER_NAME
    tier: gold
    team: mobile
    consumer_groups:
      - $GROUP_ID
capture:
  - variable: PRINCIPAL_ID
    jq: ".id"
{% endkonnect_api_request %}
<!--vale on-->

In this request:

- `type` is `user` or `agent`, as you chose in [Determine if you need to create users or agents](#determine-if-you-need-to-create-users-or-agents).
- `consumer_groups` is a reserved metadata key, set to the IDs of the AI Consumer's AI Consumer Groups. The principal stays in those AI Consumer Groups after you unlink the AI Consumer in step 7. See [Principal entity mapping](/identity/principals/#principal-entity-mapping).
- `tier` and `team` are plain metadata attributes. A principal holds up to 50 metadata keys.

Convert each AI Consumer Group that expresses a tier, team, or budget into a plain attribute now, because step 6 Policies read these attributes directly.

### Add the API key or OIDC identity

Add what the principal authenticates with.

{% navtabs "principal-credential" %}
{% navtab "API key" %}

Import the same value the client already sends.
{{site.konnect_short_name}} stores only a salted one-way hash, so after this call your secret store is the only place the plaintext exists.

Repeat this section once for every credential, because each one is imported separately.

Set `CREDENTIAL_NAME` to the credential's name, and `KEY` to its key, read from your secret store:

```sh
export CREDENTIAL_NAME='YOUR_CREDENTIAL_NAME'
export KEY='YOUR_KEY'
```

Import the key with the `/v2/directories/{directoryId}/principals/{principalId}/api-keys` endpoint.
The request writes the response to `/dev/null` because the response echoes the key back:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$PRINCIPAL_ID/api-keys
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
output: /dev/null
body:
  type: imported
  name: $CREDENTIAL_NAME
  secret: $KEY
{% endkonnect_api_request %}
<!--vale on-->

After the request succeeds, remove the key from your shell environment:

```sh
unset KEY
```

In this request:

- Set `name` to the AI Consumer credential's name, so the two are easy to match.
- If the AI Consumer's credential expires, add `expires_at` to the request body with the same time as an ISO-8601 timestamp, for example `2027-03-01T00:00:00Z`. Omit it for keys that don't expire.

A rejection for a duplicate means another principal already holds that key.
Go back to the duplicate-key check in step 1.

{% endnavtab %}
{% navtab "OIDC" %}

For AI Consumers that authenticate with a token, add an OIDC identity that matches the claim your OpenID Connect auth strategy maps, using the `/v2/directories/{directoryId}/principals/{principalId}/identities` endpoint:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$PRINCIPAL_ID/identities
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  type: oidc
  issuer: $ISSUER_URL
  claim:
    name: sub
    value: $CUSTOM_ID
{% endkonnect_api_request %}
<!--vale on-->

The issuer must match the token's `iss` claim exactly, including any trailing slash.

{% endnavtab %}
{% endnavtabs %}

### Link the principal to its AI Consumer

Link each principal to its AI Consumer by adding a `control_plane_consumer` identity to the principal.
When a request authenticates as the principal, {{site.ai_gateway}} loads the linked AI Consumer into the request context, so AI Consumer-scoped Policies, ACLs, and analytics keep working.

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$PRINCIPAL_ID/identities
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  type: control_plane_consumer
  control_plane_id: $AI_GATEWAY_ID
  consumer_id: $CONSUMER_ID
{% endkonnect_api_request %}
<!--vale on-->

A principal links to at most one AI Consumer per {{site.ai_gateway}}.
If the same caller exists on several {{site.ai_gateway}} control planes, add one link per control plane, each with that control plane's ID in `control_plane_id`.

## Step 4: Verify principals before cutover

Run every key through {{site.identity}} on a test entity and expect a pass for each one.
Step 4 runs the same check as step 2, pointed at a principal-backed auth strategy instead of the AI Consumer one.
This step doesn't change production traffic, so there's nothing to roll back.
In step 8, you delete the check agents and restore `negative_ttl_secs`.

### Shorten the negative cache

By default, a gateway caches a failed lookup for 10 minutes, so a key you fix keeps failing until the cache expires.
Lower `negative_ttl_secs` to its 300-second minimum for the migration.
See [Lookup caching](/identity/directories/#lookup-caching).

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID
status_code: 200
method: PATCH
headers:
  - 'Content-Type: application/json'
body:
  negative_ttl_secs: 300
{% endkonnect_api_request %}
<!--vale on-->

### Capture the directory name

Auth strategies refer to the directory by name.
Capture the name from the directory ID with the `/v2/directories/{directoryId}` endpoint:

<!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID
status_code: 200
method: GET
capture:
  - variable: DIRECTORY_NAME
    jq: ".name"
{% endkonnect_api_request %}
<!--vale on-->

### Check API key and OIDC callers

Use the tab that matches the AI Consumer's auth method.

{% navtabs "verify-principals" %}
{% navtab "API key" %}

Create a new strategy rather than editing your current one, so production is untouched.
Copy `key_names`, `key_in_header`, `key_in_query`, and `key_in_body` exactly from your current strategy.
Clients keep working unchanged only if the key is read from the same place.

Create a Key Auth strategy that resolves keys against your directory:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/auth-strategies
status_code: 201
method: POST
headers:
  - 'Content-Type: application/json'
body:
  name: kong-identity-key-auth
  display_name: Kong Identity key auth
  type: key-auth
  config:
    key_names:
      - apikey
    key_in_header: true
    key_in_query: true
    hide_credentials: true
    identity_realms: []
    principals:
      enabled: true
      directory: $DIRECTORY_NAME
{% endkonnect_api_request %}
<!--vale on-->

Principal mapping can't be combined with `identity_realms`, which is why that list is empty.
See [Configure dynamic Policy config with CEL in {{site.ai_gateway}}](/ai-gateway/configure-dynamic-plugin-config-with-cel/).

{:.danger}
> **Leave `principals.error_on_miss` at its default (`true`), and never set it to `false` on a Key Auth strategy.**
> With `false`, a key that {{site.identity}} doesn't recognize isn't rejected.
> The request is processed without an AI Consumer and without a principal, or as the anonymous AI Consumer if the strategy has one.
> Any key, including a made-up one, is then sent to your upstreams.
> A request without a key is still rejected.

When a key resolves to a principal with an AI Consumer link, the strategy loads the linked AI Consumer as it does for a direct AI Consumer key.
It sets `X-Consumer-ID`, `X-Consumer-Custom-ID`, and `X-Consumer-Username` wherever the AI Consumer has those values, so the step 2 check works unchanged here.

Create a second check agent like the one in step 2, with the `kong-identity-key-auth` strategy and its own route path.
Repeat the step 2 check against it.
The following table lists each result, what it means, and the fix:

{% table %}
columns:
  - title: Result
    key: result
  - title: Meaning
    key: meaning
  - title: Fix
    key: fix
rows:
  - result: "`200`, `X-Consumer-Username` matches"
    meaning: "The key resolved to a principal, and the link loaded the right AI Consumer."
    fix: "None."
  - result: "`200`, no `X-Consumer-Username`"
    meaning: "The key resolved to a principal, but the AI Consumer link is missing or points at the wrong control plane."
    fix: "Recheck the link in step 3. If this happens for every key, check that `error_on_miss` hasn't been set to `false`."
  - result: "`401`"
    meaning: "The key isn't in the directory, or this gateway isn't allowed to use the directory."
    fix: "Correct the key or the directory's `allowed_control_planes`, wait out the negative cache, then retry."
{% endtable %}

Keys are unique within a directory, so a `200` can only mean the principal you imported that key onto.

{% endnavtab %}
{% navtab "OIDC" %}

For OIDC AI Consumers, get a token for one test client per issuer and confirm the OIDC identity matches its claim.
You run the live check in step 5, because a gateway uses a single OpenID Connect auth strategy for its AI Models.

{% endnavtab %}
{% endnavtabs %}

## Step 5: Cut over authentication

An AI Model takes one Key Auth strategy and one OpenID Connect auth strategy.
An AI Agent or AI MCP Server takes one strategy in total.
See [Assigning an AI Auth Strategy](/ai-gateway/entities/ai-auth-strategy/#assigning-an-ai-auth-strategy).
You can't run both Key Auth strategies on one entity at the same time, so swap one entity at a time to limit the impact.

{% navtabs "cutover" %}
{% navtab "API key" %}

Cut over by swapping each entity's Key Auth strategy reference from your current strategy to `kong-identity-key-auth`.
Clients send the same key to the same place, and every existing Policy still applies through the linked AI Consumer.
To roll back, make the same swap in reverse.

Cut over API key callers in waves, starting with a canary:

1. **Pick a canary.** Choose one low-traffic AI Model, AI Agent, or AI MCP Server whose callers all passed step 4.
1. **Swap the reference.** Replace the old strategy in the entity's `access.auth_strategies` with `kong-identity-key-auth`, and leave the other entries unchanged. If `kongctl` or Terraform manages the entity, make the change there.
1. **Watch for an hour.** In {{site.konnect_short_name}} Explorer, compare the entity's `401` rate and request volume to the previous hour. Per-Consumer analytics should be unchanged, because the link still loads each AI Consumer.
1. **Continue in waves.** Move the remaining entities in batches.

To size a wave, multiply the number of callers by the number of data plane nodes.
Each node keeps its own cache, so a caller's first request on each node is a separate lookup that bypasses the cache.
With 10 nodes behind a load balancer, one wave of 50 callers can cause up to 500 lookups.
A directory allows 100 lookups per second that bypass the cache, so keep the number of simultaneous lookups well under that.
See [Directory limitations](/identity/directories/#directory-limitations).

You can instead enable `principals` on your existing strategy, which cuts over every entity that references it in one change.
That's faster, but it doesn't give you a canary, so reserve it for small gateways.
The same `error_on_miss` rule applies: leave it at `true`.

{% endnavtab %}
{% navtab "OIDC" %}

An OpenID Connect auth strategy can map to a principal and an AI Consumer at the same time.
When `match_consumer` is on (the default), {{site.ai_gateway}} loads the AI Consumer linked to a [matched principal](/ai-gateway/entities/ai-auth-strategy/#principal-mapping).
Add principal mapping to your existing strategy, with `error_on_miss: false`.
Tokens without a principal then still authenticate through `consumer_claims`, as they do without principal mapping.

The following example adds principal mapping to an OpenID Connect auth strategy named `legacy-oidc`:

<!--vale off-->
{% konnect_api_request %}
url: /v1/ai-gateways/$AI_GATEWAY_ID/auth-strategies/legacy-oidc
status_code: 200
method: PUT
headers:
  - 'Content-Type: application/json'
body:
  name: legacy-oidc
  display_name: Legacy OIDC
  type: openid-connect
  config:
    issuer: $ISSUER_URL
    client_id:
      - $CLIENT_ID
    client_secret:
      - $CLIENT_SECRET
    auth_methods:
      - bearer
    scopes:
      - my-scope
    consumer_claims:
      - - sub
    cache_tokens_salt: legacy-oidc-salt
    principals:
      enabled: true
      directory: $DIRECTORY_NAME
      error_on_miss: false
{% endkonnect_api_request %}
<!--vale on-->

Invalid tokens are still rejected.
`error_on_miss` only affects valid tokens without a matching principal.
See [Default termination behavior](/ai-gateway/entities/ai-auth-strategy/#default-termination-behavior).
For those tokens, the auth strategy uses `consumer_claims` instead.
If the claim matches an AI Consumer, the request is mapped to that AI Consumer without an authenticated principal, the same as before you enabled principal mapping.
You set `error_on_miss` back to `true` in step 8, after you remove `consumer_claims`.

`X-Consumer-*` headers are set for an OIDC caller only when `match_consumer` is on and the principal's linked AI Consumer is loaded.
If you've turned `match_consumer` off, or the link is missing, the request still authenticates as the principal, but the upstream doesn't receive those headers.

{% endnavtab %}
{% endnavtabs %}

### Rollback

To roll back the cutover, undo whichever change you made in this step:

- For Key Auth, set the AI Model, AI Agent, or AI MCP Server back to the old Key Auth strategy.
- For OIDC, update the OpenID Connect auth strategy to remove `principals`.

The AI Consumers and their credentials still exist, so the old configuration applies again as soon as the data planes receive the update.
Clients keep using the same keys and tokens.

## Step 6: Move policy off AI Consumers and groups

Rewrite everything that names an AI Consumer or AI Consumer Group so that it reads principal attributes instead.
While the links are in place, `consumer.*` and `consumer_group.*` still resolve, so you can make this change one Policy at a time.
To roll back, revert that Policy.
The following table maps each AI Consumer-scoped rule to its replacement:

{% table %}
columns:
  - title: What you have
    key: today
  - title: What replaces it
    key: replacement
rows:
  - today: "An AI Policy in an AI Consumer's `policies` list"
    replacement: "The same Policy on the AI Model, AI Agent, or AI MCP Server (or global), with a `condition` such as `principal.id == \"YOUR_PRINCIPAL_ID\"`"
  - today: "An AI Policy attached to an AI Consumer Group"
    replacement: "The same Policy with a metadata condition: `has(principal.metadata.tier) && principal.metadata.tier == \"gold\"`"
  - today: "A `condition` that reads `consumer.username` or `consumer_group.names`"
    replacement: "The same condition rewritten against `principal.id` or `principal.metadata`. See [AI Policy conditions](/ai-gateway/conditions/)."
  - today: "`access.acls` `allow` or `deny` lists of AI Consumers or groups"
    replacement: "`access.acls.allow_when` or `deny_when` with a [CEL](/ai-gateway/configure-dynamic-plugin-config-with-cel/) expression on `principal.id` or `principal.metadata`. This works the same on AI Models, AI Agents, and AI MCP Servers."
  - today: "Per-tier rate limit Policies, one per AI Consumer Group"
    replacement: "One [Rate Limiting Advanced Policy](/ai-gateway/policies/rate-limiting-advanced/) (type `rate-limiting-advanced`) with `identifier: principal` and `expressions.limit` read from `principal.metadata`. The [AI Rate Limiting Advanced Policy](/ai-gateway/policies/ai-rate-limiting-advanced/) doesn't support `expressions`. See [Configure dynamic Policy config with CEL in {{site.ai_gateway}}](/ai-gateway/configure-dynamic-plugin-config-with-cel/)."
{% endtable %}

### Rules for writing conditions

Follow these rules when you write a condition:

- **Always guard metadata with `has()`.** Reading a metadata key that a principal doesn't have is a runtime error, and the data plane returns a `500` for that request. Write `has(principal.metadata.tier) && principal.metadata.tier == "gold"`, never the bare comparison.
- **Prefer one Policy with expressions over many conditioned copies.** An AI Consumer-scoped Policy overrides the same Policy type at a broader scope. A condition doesn't recreate that override: if the most specific Policy's condition is false, {{site.ai_gateway}} skips it and doesn't apply a broader one. A single Policy whose limit is read from metadata avoids the problem.
- **Order ACL entries deliberately.** `allow_when` entries are evaluated in order, and an entry that fails to evaluate can deny the request or fail it with a `500`. See [CEL-based ACLs](/ai-gateway/entities/ai-model/#cel-based-acls).

### Avoid double enforcement

For limits, budgets, and guardrails, swap the old Policy for the new one in a single update.
If both run during an overlap, the stricter of the two applies, or a caller's requests are counted twice.

Rate limit counters keyed by AI Consumer aren't transferred to counters keyed by principal.
Make the swap at a window boundary, especially for daily or monthly token budgets.
Otherwise a caller near their limit starts again from zero.

### Check before moving on

Before you continue to step 7, confirm that no AI Policy, condition, or ACL references an AI Consumer or AI Consumer Group by name or ID.
The only exception is the `consumer_groups` metadata key, if you've chosen to keep using AI Consumer Groups.

## Step 7: Unlink and soak

Remove the AI Consumer links one cohort at a time and confirm that nothing changes.
Gateway behavior should be identical with and without the link, because step 6 moved every rule onto the principal.
If behavior changes, something still depends on an AI Consumer: relink and fix it.

1. **Unlink.** Delete each principal's `control_plane_consumer` identity. If you're also retiring AI Consumer Groups, remove the `consumer_groups` metadata key in the same change. Capture the identity ID from the principal's identity list, then delete that identity:

   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$PRINCIPAL_ID/identities
status_code: 200
method: GET
capture:
  - variable: IDENTITY_ID
    command: "jq -r '.data[] | select(.type == \"control_plane_consumer\") | .id'"
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->

   <!--vale off-->
{% konnect_api_request %}
url: /v2/directories/$DIRECTORY_ID/principals/$PRINCIPAL_ID/identities/$IDENTITY_ID
status_code: 204
method: DELETE
indent: 3
{% endkonnect_api_request %}
   <!--vale on-->
1. **Wait for the cache to expire.** Data planes keep a principal, link included, for the directory's `ttl_secs`: 10 minutes by default. Verify the change only after that.
1. **Watch the same signals as step 5.** Look at `401` and `403` rates, rate limit headers on a sample of callers, and guardrail and ACL outcomes. In AI Policy conditions, `consumer.*` fields evaluate to `null` for this cohort after unlinking, so any condition that still reads them stops matching, without raising an error.
1. **Soak.** Leave each cohort unlinked for at least 7 days. Make it longer for callers with weekly or monthly jobs, so every pattern has run at least once.

After unlinking, new usage is attributed to principals instead of AI Consumers.
Use the `legacy_consumer_id` metadata to join reports across the cutover.

To roll back, re-add the `control_plane_consumer` identity from step 3.
{{site.ai_gateway}} loads the AI Consumer again on that principal's next lookup, after the cache expires.

## Step 8: Delete AI Consumers and AI Consumer Groups

Delete a cohort's AI Consumers only after its soak shows zero traffic attributed to them.
This is the one step you can't undo.
For API key callers, after an AI Consumer and its credentials are deleted, your secret store and the principal's hashed copy are the only record of each key.

### Before you delete

Export the cohort's AI Consumers, credentials, AI Consumer Groups, and any AI Consumer-scoped AI Policies, and keep the export:

```sh
kongctl dump declarative --resources=ai_gateways --include-child-resources --filter-name "$AI_GATEWAY_NAME"
```

The dump holds configuration only.
{{site.konnect_short_name}} can't return generated API key secrets, so for API key callers, the plaintext keys exist only in your secret store.

Then confirm the following before you delete anything:

- In {{site.konnect_short_name}} Explorer, the cohort's AI Consumers didn't receive any requests during the soak.
- No AI Policy, condition, or ACL references them. Run the step 6 check again. The AI Rate Limiting Advanced Policy still relies on AI Consumer Groups. See [Known issues](#known-issues).

### Delete in this order

1. AI Policies that were attached only to these AI Consumers or groups. They no longer run for anyone.
1. The AI Consumers. Remove them from your `kongctl` or Terraform files in the same change, so the next apply doesn't recreate them.
1. AI Consumer Groups that are now empty and not referenced. Check that no principal's `consumer_groups` metadata still holds the group's ID.
1. For API key callers only, the two check agents from steps 2 and 4. The step 2 agent still references the old Key Auth strategy, so delete it first.
1. For API key callers only, the old Key Auth strategy, after no entity references it. To see what still uses it, send a `GET` request to `/v1/ai-gateways/$AI_GATEWAY_ID/auth-strategies/$KEY_AUTH_STRATEGY_NAME/usage`.

### Finish the auth configuration

After you delete the AI Consumers, make the following changes:

- **OIDC:** After every OIDC AI Consumer is deleted, remove `consumer_claims` from the OpenID Connect auth strategy and set `principals.error_on_miss` to `true`. From then on, a valid token without a matching principal is rejected.
- **Directory:** Set `negative_ttl_secs` back to your preferred value (600 seconds is the default).

## Known issues

The AI Rate Limiting Advanced Policy can't be applied to groups in AI Access Management.
Keep using AI Consumer Groups for this Policy.

## Troubleshooting

Most failures come from one of three causes: a cache that hasn't expired yet, a key read from a different place than before, or a rule that still references an AI Consumer.
The following table lists common symptoms, their likely causes, and the fixes:

{% table %}
columns:
  - title: Symptom
    key: symptom
  - title: Likely cause
    key: cause
  - title: Fix
    key: fix
rows:
  - symptom: "Step 2 returns `401`"
    cause: "The key you hold isn't the AI Consumer's current credential."
    fix: "Look for a rotated or second credential. If nobody has the current key, plan a rotation for that caller."
  - symptom: "Step 2 returns `200` with a different AI Consumer name"
    cause: "Your records map the key to the wrong AI Consumer."
    fix: "Correct your records before importing."
  - symptom: "Key import is rejected as a duplicate"
    cause: "Another principal in the directory already holds that key."
    fix: "Find the other caller that uses the same key and rotate one of the two keys."
  - symptom: "`401` after you fixed a key"
    cause: "The data plane cached the failed lookup."
    fix: "Wait for `negative_ttl_secs` (300 seconds minimum), then retry."
  - symptom: "Every caller gets `401` after cutover"
    cause: "The new strategy reads the key from a different header or parameter, the directory name is wrong, or the directory doesn't allow this gateway."
    fix: "Roll back. Compare `key_names` and `key_in_*` with the old strategy, and check `allowed_control_planes`."
  - symptom: "`500` with \"error evaluating plugin condition\""
    cause: "A condition reads a metadata key that the principal doesn't have."
    fix: "Guard it with `has()`."
  - symptom: "`403` after changing an ACL to `allow_when`"
    cause: "An entry failed to evaluate, or a data plane older than {{site.ai_gateway}} 2.3 skipped the configuration."
    fix: "Add `has()` guards. Check the data plane's compatibility status."
  - symptom: "A Policy stops applying after unlinking"
    cause: "It's still scoped to an AI Consumer or group, or its condition reads `consumer.*`."
    fix: "Relink, finish step 6 for that Policy, then unlink again."
  - symptom: "A metadata change doesn't take effect yet"
    cause: "The principal is still cached on the data plane."
    fix: "Wait up to the directory's `ttl_secs` (600 seconds by default)."
  - symptom: "A spike of slow first requests or lookup errors at cutover"
    cause: "Too many lookups that bypass the cache at once against the 100-per-second directory limit. Each data plane node looks up a caller separately."
    fix: "Roll back that wave and cut over in smaller batches (see step 5)."
  - symptom: "Unknown or made-up keys get `200`"
    cause: "`principals.error_on_miss` is `false` on a Key Auth strategy, so an unrecognized key is processed without an identity."
    fix: "Set it back to `true` immediately."
  - symptom: "Principal isn't in its AI Consumer Group after unlinking"
    cause: "The `consumer_groups` metadata key is missing, or it holds a value that isn't an AI Consumer Group ID from this {{site.ai_gateway}}."
    fix: "Set it to the IDs of the AI Consumer Groups from this {{site.ai_gateway}}."
{% endtable %}
