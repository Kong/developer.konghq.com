Leave the zone working directory and delete it:

```sh
if [ -n "$MESH_INSTALL_DIR" ]; then
  cd "$(dirname "$MESH_INSTALL_DIR")"
  rm -rf "$MESH_INSTALL_DIR"
fi
```
{: data-test-cleanup="block" }
