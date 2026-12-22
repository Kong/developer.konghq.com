Delete the test namespace:

```sh
kubectl delete namespace kong-mesh-demo --ignore-not-found
```
{: data-test-cleanup="block" }

Uninstall the zone release:

```sh
helm uninstall kong-mesh --namespace kong-mesh-system --ignore-not-found
```
{: data-test-cleanup="block" }

Delete the zone namespace and the `cp-token` Secret in it:

```sh
kubectl delete namespace kong-mesh-system --ignore-not-found
```
{: data-test-cleanup="block" }
