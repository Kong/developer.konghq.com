CEL-based ACLs control access with [CEL](https://cel.dev/) boolean expressions instead of a static list of names.
Use them when access depends on Consumer attributes or request context, not only on fixed names.
To use them, set `allow_when` or `deny_when` on the {{include.scope}}[`access.acls`]({{include.anchor}}) object.
Each field is an array of expressions, 1 to 1024 characters each.
The data plane evaluates the expressions on each request against the authenticated caller and the request itself.
The caller is the AI Consumer and, when the AI Auth Strategy maps one, the {{site.identity}} [Principal](/identity/principals/).
Expressions can also read `actors`, the separate entities acting on that Principal's behalf.
The expressions use the same field vocabulary as [plugin conditions](/gateway/plugins/conditions/).
See [AI Policy conditions](/ai-gateway/conditions/#context-fields) for the full field list.
Configure exactly one of `allow`, `deny`, `allow_when`, or `deny_when` per `access.acls` object.

The following example allows requests from AI Consumers in the `internal-teams` AI Consumer Group, and from the AI Consumer `alice`:

```yaml
access:
  acls:
    allow_when:
      - 'consumer_group.names != null && "internal-teams" in consumer_group.names'
      - 'consumer.username == "alice"'
```

Expressions can use `exists()`, `all()`, `map()`, `filter()`, `size()`, and `default()`.
You can also index a list, such as `actors[0]`.
The only restriction is that `default()` must wrap the whole expression.
{{site.ai_gateway}} saves an expression such as `default(x, false) && y`, but the data plane rejects it when it syncs the configuration.
Until you fix the expression, no further configuration changes reach the data plane.

The following example allows a request only when an agent acts for an AI Consumer in one specific AI Consumer Group.
Both `actors` and `consumer_group.names` are `null` for a request without that context, so each needs its own check:

```yaml
access:
  acls:
    allow_when:
      - 'actors != null && consumer_group.names != null && "internal-teams" in consumer_group.names && actors.exists(a, has(a.metadata.kind) && a.metadata.kind == "agent")'
```

For an actor's own groups and metadata, `exists()` and `size()` don't need a null guard, because {{site.ai_gateway}} sets both to an empty value when an actor has none:

```yaml
access:
  acls:
    allow_when:
      - 'actors != null && actors[0].groups.exists(g, g.id == "6c1c95a0-5fcb-4b9c-9c39-6a4f0c4d0b3e")'
```

Reading a key that an actor's metadata doesn't have still needs a `has()` check:

```yaml
access:
  acls:
    allow_when:
      - 'actors != null && has(actors[0].metadata.tier) && actors[0].metadata.tier == 3'
```

{{site.konnect_short_name}} compiles and type-checks each expression when you create or update the {{include.entity}}.
{{site.konnect_short_name}} rejects an entry that doesn't compile or doesn't evaluate to a boolean with HTTP 400.
The error message describes the problem, for example `expression must evaluate to a boolean`. It doesn't identify which array entry caused it.

At runtime, entries are evaluated in order with OR semantics.
A match in `allow_when` allows the request, and a match in `deny_when` denies it with HTTP 403.
The two fields differ in what happens when an entry fails to evaluate:

* **If an entry matches:** For `allow_when`, the request is allowed and later entries aren't evaluated. For `deny_when`, the request is denied with HTTP 403 and later entries aren't evaluated.
* **If no entry matches:** For `allow_when`, the request is denied with HTTP 403, whether or not an entry failed to evaluate. For `deny_when`, the request is allowed, unless an entry failed to evaluate.
* **If an entry fails to evaluate:** The expression counts as a non-match. For `allow_when`, {{site.ai_gateway}} still evaluates the remaining entries, so a later match allows the request. For `deny_when`, evaluation stops at the first failure and the request fails closed with HTTP 500.

When you set `allow_when` or `deny_when`, {{site.ai_gateway}} ignores `include_consumer_groups`.
It also doesn't send the `X-Consumer-Groups` and `X-Authenticated-Groups` headers upstream.

CEL-based ACLs need {{site.base_gateway}} 3.16 or later data planes.
Data planes on earlier versions report the skipped configuration in their compatibility status.
