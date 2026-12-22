Stop the control plane this guide started:

```sh
if [ -f "$MESH_INSTALL_DIR/kuma-cp.pid" ]; then
  kill "$(cat "$MESH_INSTALL_DIR/kuma-cp.pid")" 2>/dev/null || true
fi
```
{: data-test-cleanup="block" }

Leave the zone working directory and delete it:

```sh
if [ -n "$MESH_INSTALL_DIR" ]; then
  cd "$(dirname "$MESH_INSTALL_DIR")"
  rm -rf "$MESH_INSTALL_DIR"
fi
```
{: data-test-cleanup="block" }
