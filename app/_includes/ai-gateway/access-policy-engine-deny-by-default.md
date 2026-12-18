{:.danger}
> **Warning:** When a gateway opts in to the Access Policy Engine, it blocks every request from a {{site.identity}} principal unless a rule allows it.
> Traffic that works today stops until your rules cover it, and this can cause an outage in production.
> Create your allow rules before you opt in.
>
> To undo an opt-in, go to **Policies** > **Access** in {{site.konnect_short_name}}, click **Manage**, and click **Opt out** for the gateway.
> With the API, set `access_policy_engine.enabled` to `false` in the gateway's settings.
> Your access rules stay saved.
