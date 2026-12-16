Leave the zone working directory and delete it:

```sh
cd "$(dirname "$MESH_INSTALL_DIR")"
rm -rf "$MESH_INSTALL_DIR"
```
{: data-test-cleanup="block" }
