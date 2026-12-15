{% if page.layout == 'gateway_entity' %}
{% case include.presenter.entity_type %}
{% when 'model-provider' %}
The following creates a new AI Model Provider. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click **Models**.
1. Under **Models**, click **Providers**.
1. From the **Gateway** dropdown menu, select your {{site.ai_gateway}}.
1. Click **New provider**.
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. From the **Provider** dropdown menu, select your provider (for example: `{{ include.presenter.data['type'] }}`).
1. In **Authentication**, select **Provided by AI gateway** or **Provided by client or agent**.
1. If you selected **Provided by AI gateway**, enter the credentials that the provider requires.
1. Click **Create**.
{% when 'auth-strategy' %}
The following creates a new AI Auth Strategy. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click [**Gateways**](https://cloud.konghq.com/ai-manager/v2/gateways).
1. Select your {{site.ai_gateway}}.
1. Click the **Auth strategies** tab.
1. Click **New auth strategy**.
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. In **Type**, select **Key authentication** or **OpenID Connect**.
1. In **Configuration**, configure the fields for the type you selected.
1. Click **Create**.
{% when 'policy' %}
The following creates a new AI Policy. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click [**Gateways**](https://cloud.konghq.com/ai-manager/v2/gateways).
1. Select your {{site.ai_gateway}}.
1. Click the **Policies** tab.
1. Click **New policy**.
1. In the policy catalog, find the policy (for example: `{{ include.presenter.data['type'] }}`) and click **Configure**.
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
{% if include.presenter.data['global'] %}
1. In **Scope**, select **Global**.
1. In **Policy configuration**, configure the policy fields.
1. Click **Create**.
{% else %}
1. In **Scope**, select **Scoped**.
1. In **Policy configuration**, configure the policy fields.
1. Click **Create and next**.
1. Select the models, MCP servers, or agents that the policy applies to.
{% endif %}
{% when 'consumer' %}
The following creates a new AI Consumer. Consumers are managed in the API view of {{site.konnect_short_name}}. Suggested values are shown in backticks:

1. On the far left of {{site.konnect_short_name}}, click **API** to switch to the API view.
1. In the {{site.konnect_short_name}} sidebar, click **{{site.ai_gateway}}**.
1. Select your {{site.ai_gateway}}.
1. Click the **Consumers** tab.
1. Click **New consumer**.
1. In **Consumer type**, select **API key** or **OAuth**.
1. Click **Next**.
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. In the **Custom ID** field, enter a unique ID.
1. If you selected **OAuth**, click **Create**.
1. If you selected **API key**, click **Next**.
1. In the **Display name** field, enter a name for the key.
1. Choose one of the following methods to create your API key:
    * Manually enter a key, save it, then click **Create key**
    * Click **Generate key**, save the generated key, then click **Create key**.
    * Click **Create key**. The generated key appears in a dialog. Save the key and click **Done**.
    * Click **Skip** to add a key later.
{% when 'consumer_group' %}
The following creates a new AI Consumer Group. Consumer Groups are managed in the API view of {{site.konnect_short_name}}. Suggested values are shown in backticks:

1. On the far left of {{site.konnect_short_name}}, click **API** to switch to the API view.
1. In the {{site.konnect_short_name}} sidebar, click **{{site.ai_gateway}}**.
1. Select your {{site.ai_gateway}}.
1. Click the **Consumers** tab.
1. Click the **Groups** tab.
1. Click **New consumer group**.
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. Optional: Select the Consumers to add to the group.
1. Click **Create**.
{% when 'model' %}
The following creates a new model. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click **Models**.
1. Under **Models**, click **Models**.
1. From the **Gateway** dropdown menu, select your {{site.ai_gateway}}.
{% if include.presenter.data['type'] == 'api' %}
1. From the **New** dropdown menu, select "Provider API".
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. In **Target provider**, select your provider (for example: `{{ include.presenter.data['targets'][0]['provider'] }}`).
1. In **Capabilities**, select the provider APIs to expose.
{% else %}
1. From the **New** dropdown menu, select "Model".
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. In **Target models**, select a **Provider** (for example: `{{ include.presenter.data['targets'][0]['provider'] }}`).
1. In the **Target model** field, enter `{{ include.presenter.data['targets'][0]['name'] }}`.
1. In **Capabilities**, select the capabilities and API formats that the model supports.
{% endif %}
1. In **Routing**, in the **Base path** field, enter `{{ include.presenter.data['config']['route']['paths'][0] | default: '/' }}`.
1. Optional: In **Authentication**, select an auth strategy.
1. Optional: In **Policies**, click **Add access rule** to control who can call the model.
1. Click **Create**.
{% when 'agent' %}
The following creates a new agent. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click **Agents**.
1. From the **Gateway** dropdown menu, select your {{site.ai_gateway}}.
1. Click **New agent**.
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. From the **Type** dropdown menu, select "A2A (Agent-to-Agent)".
1. In the **URL** field, enter `{{ include.presenter.data['config']['url'] }}`.
1. In **Route**, in the **Base path** field, enter `{{ include.presenter.data['config']['route']['paths'][0] | default: '/' }}`.
1. Optional: In **Access**, select an **Auth strategy** and enable **Restrict access with an ACL**.
1. Click **Create**.
{% when 'mcp_server' %}
{% assign mcp_type = include.presenter.data['type'] %}
{% assign connection = '' %}
{% assign source = '' %}
{% case mcp_type %}
{% when 'passthrough-listener' %}{% assign connection = 'Passthrough' %}
{% when 'listener' %}{% assign connection = 'Interface' %}
{% when 'conversion-listener' %}{% assign connection = 'From API' %}
{% when 'upstream-server' %}{% assign source = 'MCP server' %}
{% when 'conversion-only' %}{% assign source = 'API' %}
{% endcase %}
{% if source != '' %}
The following creates a new tool source. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click **MCP Servers**.
1. From the **Gateway** dropdown menu, select your {{site.ai_gateway}}.
1. From the **New** dropdown menu, select "Tool source".
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. In **Source**, select **{{ source }}**.
{% else %}
The following creates a new AI MCP Server. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click **MCP Servers**.
1. From the **Gateway** dropdown menu, select your {{site.ai_gateway}}.
1. From the **New** dropdown menu, select "MCP server".
1. In the **Display name** field, enter `{{ include.presenter.data['display_name'] }}`.
1. In **Connection**, select **{{ connection }}**.
{% endif %}
{% if connection == 'Interface' %}
1. In **Configuration**, from the **Sources** dropdown menu, select the tool sources to expose.
{% else %}
{% if connection == 'From API' or source == 'API' %}{% assign default_url = 'https://api.example.com' %}{% else %}{% assign default_url = 'https://mcp.example.com' %}{% endif %}
{% if include.presenter.data['config']['targets'] %}
1. In **Upstream**, select **Multiple targets**.
{% for target in include.presenter.data['config']['targets'] %}
{% if forloop.index > 2 %}
1. Click **Add target**.
{% endif %}
1. In target row {{ forloop.index }}, in the **Address** field, enter `{{ target['address'] }}`.
{% if target['weight'] and target['weight'] != 100 %}
1. In target row {{ forloop.index }}, in the **Weight** field, enter `{{ target['weight'] }}`.
{% endif %}
{% if target['failover'] %}
1. In target row {{ forloop.index }}, enable **Failover only**.
{% endif %}
{% endfor %}
{% assign algorithm = include.presenter.data['config']['balancer']['algorithm'] %}
{% if algorithm %}
1. In **Load balancing**, from the **Algorithm** dropdown menu, select "{{ algorithm | replace: '-', ' ' | capitalize }}".
{% endif %}
{% else %}
1. In **Upstream**, select **Single URL**.
1. In the **Upstream URL** field, enter `{{ include.presenter.data['config']['url'] | default: default_url }}`.
{% if connection == 'Passthrough' or source == 'MCP server' %}
1. Optional: To connect a third-party MCP server such as GitHub or Slack, click **Browse library** instead.
1. Optional: In the **Choose an MCP server** dialog, click the MCP server. {{site.konnect_short_name}} fills in the display name and the upstream URL, which you can change afterwards.
{% endif %}
{% endif %}
{% endif %}
1. In **Routing config**, in the **Base path** field, enter `{{ include.presenter.data['config']['route']['paths'][0] | default: '/' }}`.
{% if connection == 'From API' or source == 'API' %}
{% assign tools = include.presenter.data['tools'] %}
{% if tools %}
{% for tool in tools %}
1. In **Tools**, click **Add tool**.
1. In the **Name** field, enter `{{ tool['name'] }}`.
1. In the **Description** field, enter `{{ tool['description'] }}`.
1. From the **Method** dropdown menu, select "{{ tool['method'] }}".
{% if tool['path'] %}
1. In the **Path** field, enter `{{ tool['path'] }}`.
{% endif %}
{% for parameter in tool['parameters'] %}
1. In **Parameters**, click **Add parameter** and add the `{{ parameter['name'] }}` parameter.
{% endfor %}
1. Click **Add tool**.
{% endfor %}
{% else %}
1. In **Tools**, click **Add tool** and define at least one tool for an API operation.
{% endif %}
{% elsif connection == 'Passthrough' %}
1. Optional: In **Tools**, click **Add tool** to allow or deny specific upstream tools.
{% elsif source == 'MCP server' %}
1. Optional: In **Tools**, click **Add tool** to override how an upstream tool is described, validated, or accessed.
{% endif %}
{% if connection == 'Passthrough' or connection == 'From API' %}
1. Optional: In **Rate limits**, click **Add rate limit** to limit calls to an MCP method or a tool.
{% endif %}
{% if source != '' %}
1. Optional: In **Authentication**, configure outbound authentication to the upstream service.
{% elsif connection == 'Interface' %}
1. Optional: In **Authentication**, select an inbound auth strategy.
{% else %}
1. Optional: In **Authentication**, select an inbound auth strategy and configure outbound authentication.
{% endif %}
{% if source == '' %}
1. Optional: In **Policies**, click **Add access rule** to control who can call the MCP server.
{% endif %}
1. Click **Create**.
{% when 'vault' %}
The following creates a new AI Vault. Suggested values are shown in backticks:

1. In the {{site.konnect_short_name}} sidebar, click [**Gateways**](https://cloud.konghq.com/ai-manager/v2/gateways).
1. Select your {{site.ai_gateway}}.
1. Click the **Vaults** tab.
1. Click **New vault**.
1. In **Vault configuration**, select the vault type (for example: `{{ include.presenter.data['type'] }}`) and enter the fields for that type.
1. In the **Name** field, enter `{{ include.presenter.data['name'] }}`.
1. Optional: In the **Description** field, enter a description.
1. Click **Save**.
{% else %}
UI instructions are not yet available for this {{site.ai_gateway}} entity type.
{% endcase %}
{% endif %}
