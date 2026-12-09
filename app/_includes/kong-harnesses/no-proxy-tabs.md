{% navtabs "no-proxy" %}
{% navtab "macOS and Linux" %}

Set both `NO_PROXY` and `no_proxy`:

```sh
list="127.0.0.1,localhost${no_proxy:+,$no_proxy}${NO_PROXY:+,$NO_PROXY}"
export no_proxy="$list" NO_PROXY="$list"
```

To keep the setting for new terminals, add these lines to your shell profile.

{% endnavtab %}
{% navtab "Windows" %}

```powershell
$env:NO_PROXY = '127.0.0.1,localhost' + $(if ($env:NO_PROXY) { ",$env:NO_PROXY" })
```

To keep the setting for new PowerShell windows, add `127.0.0.1,localhost` to the `NO_PROXY` user environment variable.

{% endnavtab %}
{% endnavtabs %}
