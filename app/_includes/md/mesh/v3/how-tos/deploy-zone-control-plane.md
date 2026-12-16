{%- assign kubectl_context = '' -%}{%- if include.kube_context %}{% assign kubectl_context = ' --context ' | append: include.kube_context %}{% endif -%}
{%- assign helm_context = '' -%}{%- if include.kube_context %}{% assign helm_context = ' --kube-context ' | append: include.kube_context %}{% endif -%}
{% if include.platform == 'kubernetes' %}
{% unless include.additional_zone %}
1. Set the KDS address for the same region as the global control plane, and create a working directory:

   ```sh
   export CONTROL_PLANE_URL="grpcs://$KONNECT_REGION.mesh.sync.konghq.com:443"
   export MESH_INSTALL_DIR="$PWD/kong-mesh-zone"
   mkdir -p "$MESH_INSTALL_DIR"
   ```
   {: data-test-step="block" }

1. Add the {{site.mesh_product_name}} Helm repository:

   ```sh
   helm repo add kong-mesh https://kong.github.io/kong-mesh-charts
   helm repo update
   ```
   {: data-test-step="block" }
{% endunless %}

1. Create the zone namespace:

   ```sh
   kubectl{{ kubectl_context }} create namespace kong-mesh-system
   ```
   {: data-test-step="block" }

1. Store the zone token in a Secret:

   ```sh
   kubectl{{ kubectl_context }} -n kong-mesh-system create secret generic cp-token \
     --from-literal=token="${{ include.var_prefix }}CONTROL_PLANE_TOKEN"
   ```
   {: data-test-step="block" }

1. Create `{{ include.values_file | default: 'values.yaml' }}`:

   ```sh
   cat <<EOF > "$MESH_INSTALL_DIR/{{ include.values_file | default: 'values.yaml' }}"
   kuma:
     controlPlane:
       mode: zone
       zone: {{ include.zone | default: 'zone-1' }}
       kdsGlobalAddress: $CONTROL_PLANE_URL
       konnect:
         cpId: $CONTROL_PLANE_ID
       zoneToken:
         secretName: cp-token
         key: token
   EOF
   ```
   {: data-test-step="block" }

1. Install the zone control plane:

   ```sh
   helm upgrade --install kong-mesh kong-mesh/kong-mesh{{ helm_context }} \
     --namespace kong-mesh-system --version "{{page.latest_release.version}}" \
     --values "$MESH_INSTALL_DIR/{{ include.values_file | default: 'values.yaml' }}" --wait --timeout 5m
   ```
   {: data-test-step="block" }

   {% unless include.zone_proxies %} This single-zone test doesn't need zone proxies; add [mesh-scoped zone proxies](/mesh/mesh-scoped-zone-proxies/) when connecting
   zones or using `MeshExternalService`.{% endunless %}
{% else %}
1. Set the KDS address for the same region as the global control plane, and create a working directory:

   ```sh
   export CONTROL_PLANE_URL="grpcs://$KONNECT_REGION.mesh.sync.konghq.com:443"
   export MESH_INSTALL_DIR="$PWD/kong-mesh-zone"
   mkdir -p "$MESH_INSTALL_DIR"
   ```
   {: data-test-step="block" }

1. Download and run the installer:

   ```sh
   (cd "$MESH_INSTALL_DIR" && curl --fail -L https://developer.konghq.com/mesh/installer.sh | VERSION="{{page.latest_release.version}}" sh)
   ```
   {: data-test-step="block" }

1. Write the zone token to a file:

   ```sh
   printf '%s' "${{ include.var_prefix }}CONTROL_PLANE_TOKEN" > "$MESH_INSTALL_DIR/cp-token"
   ```
   {: data-test-step="block" }

1. Create `config.yaml`:

   ```sh
   cat <<EOF > "$MESH_INSTALL_DIR/config.yaml"
   environment: universal
   mode: zone
   store:
     type: memory
   multizone:
     zone:
       name: {{ include.zone | default: 'zone-1' }}
       globalAddress: $CONTROL_PLANE_URL
   kmesh:
     multizone:
       zone:
         konnect:
           cpId: $CONTROL_PLANE_ID
   EOF
   ```
   {: data-test-step="block" }

   Use `store.type: memory` for testing purposes only. In a production environment, use PostgreSQL and plan
   persistence and availability. For more information, see the [Universal control plane reference](/mesh/universal-control-plane/).

1. Start the control plane in the background and write its output to `kuma-cp.log`:

   ```sh
   KUMA_MULTIZONE_ZONE_KDS_AUTH_TOKEN_PATH="$MESH_INSTALL_DIR/cp-token" \
     nohup "$MESH_INSTALL_DIR/kong-mesh-{{page.latest_release.version}}/bin/kuma-cp" run --config-file "$MESH_INSTALL_DIR/config.yaml" \
     > "$MESH_INSTALL_DIR/kuma-cp.log" 2>&1 &
   echo $! > "$MESH_INSTALL_DIR/kuma-cp.pid"
   ```
   {: data-test-step="block" }

1. Wait for the control plane to report that it's ready:

   ```sh
   curl --fail --silent --retry 30 --retry-delay 2 --retry-connrefused http://localhost:5680/ready
   ```
   {: data-test-step="block" }

   If the command fails, check `$MESH_INSTALL_DIR/kuma-cp.log` for the startup error.
{% endif %}
