---
title: Adopt APIOps with Kong
content_type: reference
layout: reference
description: Plan your move to APIOps with {{site.insomnia}}, Inso CLI, decK, kongctl, and {{site.dev_portal}}. Learn which practices to adopt first, how to split ownership between teams, and how to grow from a single pipeline to a governed API platform.

products:
  - gateway
  - insomnia
  - dev-portal
  - catalog

tools:
  - deck
  - inso-cli
  - kongctl

works_on:
  - on-prem
  - konnect

tags:
  - apiops
  - ci/cd

breadcrumbs:
  - /apiops/

related_resources:
  - text: APIOps
    url: /apiops/
  - text: APIOps with decK
    url: /deck/apiops/
  - text: Federated configuration with decK
    url: /deck/apiops/federated-configuration/
  - text: Run Inso CLI in CI
    url: /inso-cli/continuous-integration/
  - text: Publish from CI/CD with kongctl
    url: /kongctl/ci-cd/github-actions/
  - text: Follow an API change through KongAirlines
    url: /konnect-reference-platform/apiops/
---

<!-- Intro: who this guide is for and what they'll have when they finish. -->

## Why adopt APIOps

<!-- From manual Admin API/UI changes to spec-first, Git-driven, reviewed changes. -->

## Prerequisites

<!-- Prerequisites at the org level: Git hosting, CI runner, a Gateway or Konnect control plane, an OpenAPI spec (or a plan to write one). -->

## Assess where you are today

<!-- Maturity stages: manual, scripted, declarative, fully automated and governed. Help readers place themselves. -->

## Decide who owns what

<!-- Platform team vs. API teams: specs, plugins, environments, governance rules. -->

## Choose your source of truth

<!-- OpenAPI spec as the contract; decK state files and kongctl declarative config as derived artifacts. -->

## Plan your repository structure

<!-- Monorepo vs. per-team repos, where specs and generated config live, branch and environment strategy. -->

## Build the pipeline in stages

### Stage 1: Design and lint the spec

<!-- Insomnia API specs, custom linting rules, Git Sync. -->

### Stage 2: Test the spec in CI

<!-- Inso CLI lint and tests, mock servers. -->

### Stage 3: Generate and validate Gateway configuration

<!-- deck file openapi2kong, lint, validate, merge platform plugins. -->

### Stage 4: Deploy with review

<!-- deck gateway dump, diff, sync; approvals and promotion between environments. -->

### Stage 5: Publish to your developer portal

<!-- Catalog APIs, Dev Portal, kongctl in CI/CD. -->

## Enforce governance

<!-- Lint rulesets, required plugins, OAS Validation, federated configuration. -->

## Roll out across teams

<!-- Pilot with one API, templates, shared CI actions, migrating existing manually managed config. -->

## Common pitfalls

<!-- Config drift from manual edits, secrets in state files, select_tags collisions, skipping diff. -->

## Examples
