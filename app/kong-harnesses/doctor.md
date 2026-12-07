---
title: kong-harnesses doctor
description: Check one profile end to end and report each fix beside each finding.

content_type: reference
layout: reference

tools:
  - kong-harnesses

breadcrumbs:
  - /kong-harnesses/
---

The `doctor` command checks that a profile works from start to end, and shows a fix beside each problem that it finds.
Each fix says who makes it: you, or your administrator.
It checks the profile, the sign-in, the settings of each agent CLI, and the gateway.
For a profile that signs in with an identity provider, it also opens a secure connection to the token endpoint of the identity provider.
When a proxy is set for an `https://` gateway or the identity provider, `doctor` skips the direct connection check for that host and warns.
For an `http://` gateway, a proxy fails the `gateway` check, because the agent CLI would send its credential to the proxy unencrypted.
To act on each finding, see [Troubleshoot kong-harnesses](/kong-harnesses/troubleshooting/).
For what each exit code of `doctor` means, see [Exit codes of doctor](/kong-harnesses/errors/#exit-codes-of-doctor).

## CA bundle checks

`doctor` also checks each CA bundle file that `SSL_CERT_FILE` or `NODE_EXTRA_CA_CERTS` names.
`doctor` reports a result for each HTTPS server of the profile: the gateway, the identity provider when the profile uses one, and the profile server when the profile keeps its HTTPS import URL.
A profile that an earlier release imported doesn't keep that URL.
A missing or unreadable file gets a separate result.

`doctor` checks the `NODE_EXTRA_CA_CERTS` file for each client of the profile that reads the variable, with the root CAs that the client trusts when the variable is set.
A failure names the client.
`doctor` reads the `NODE_EXTRA_CA_CERTS` value of each client from the following places:

{% table %}
columns:
  - title: Client
    key: client
  - title: Source of the value
    key: source
rows:
  - client: "{{ site.claude_code }}"
    source: The `env` block of the [user settings](/kong-harnesses/profiles-for-administrators/#claude-code-settings) when that block sets the variable, or else the environment.
{% comment %}
  - client: OpenCode
    source: The environment, or the environment of the service when OpenCode runs as a background service.
  - client: omp
    source: |
      The environment.
      When the environment doesn't set the variable, the first value that isn't empty in the [`.env` files that omp reads](/kong-harnesses/profiles-for-administrators/#omp-and-pi).
      `doctor` uses the directory where you run `doctor` as the directory where omp starts.
  - client: pi
    source: The environment.
{% endcomment %}
{% endtable %}

## Command usage

{% include_cached kong-harnesses/help/doctor/index.md %}

`--report` can't go together with `--output`.
To send the `--report` output to Kong Support, see [kong-harnesses support](/kong-harnesses/support/).
