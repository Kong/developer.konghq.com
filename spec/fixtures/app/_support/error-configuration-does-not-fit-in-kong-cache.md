---
title: HTTP 413 "Configuration does not fit in LMDB database" error when posting a declarative configuration in DB-less mode
content_type: support
description: This error will occur when Kong is configured with an insufficient cache size to hold and process the new configuration.
products:
  - gateway
tldr:
  q: Why do I get an HTTP 413 "Configuration does not fit in LMDB database" error when posting a declarative configuration to Kong in DB-less mode?
  a: |
    Kong's DB-less/hybrid config store (LMDB) has a fixed map size that must be large enough to hold your declarative configuration.
---

A fixture support article whose title contains double quotes. It is copied from
`app/_support/error-configuration-does-not-fit-in-kong-cache.md` so a breadcrumb can resolve to a
title that exercises JSON escaping.
