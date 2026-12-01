This tutorial needs an identity provider that can issue a token for a user and a client at the same time: `sub` identifies the user the request is made for, and `azp` identifies the client the agent authenticates as.
A client credentials token can't do this, because its subject is the client itself.
This tutorial uses [Keycloak](http://www.keycloak.org/) and its direct access grant. The steps are similar in other standard identity providers.

#### Install and run Keycloak

Install [Keycloak](https://www.keycloak.org/guides) (version 26 or later) on your platform.

For example, you can use the Keycloak Docker image.
The following command attaches Keycloak to the same network as {{site.ai_gateway}}, so that the data plane can reach it, and publishes it on port `8081`, because the Petstore API uses `8080`:

```sh
docker run -d \
  --name keycloak \
  --network kong-ai-quickstart-net \
  -p 8081:8080 \
  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin \
  -e KC_BOOTSTRAP_ADMIN_PASSWORD=admin \
  -e KC_HOSTNAME=http://localhost:8081 \
  quay.io/keycloak/keycloak:26.4 start-dev
```
{:data-test-prereq="block"}

`KC_HOSTNAME=http://localhost:8081` makes Keycloak issue tokens with `localhost:8081` as the `iss` claim, regardless of the URL it's reached through.
The data plane validates that `iss` value but fetches keys over the Docker network, which is why the AI Auth Strategy sets `using_pseudo_issuer` and an explicit `jwks_endpoint` later in this tutorial.

#### Import the user and clients

The following command writes `keycloak-actors-import.json`.
It defines the user `dana` and four clients: `support-agent`, `prototype-agent`, and `unregistered-agent` stand in for agents, and `kong` is the client the AI Auth Strategy authenticates as.
The user has a fixed ID, so you know the `sub` claim of every token issued for `dana`.

```sh
cat > keycloak-actors-import.json <<'EOF'
{
  "ifResourceExists": "SKIP",
  "users": [
    {
      "id": "6f1d5c9e-3b1a-4c53-9a54-0d6f2f6a1b11",
      "username": "dana",
      "enabled": true,
      "emailVerified": true,
      "firstName": "Dana",
      "lastName": "Example",
      "email": "dana@example.com",
      "credentials": [
        { "type": "password", "value": "dana-password", "temporary": false }
      ]
    }
  ],
  "clients": [
    {
      "clientId": "kong",
      "enabled": true,
      "protocol": "openid-connect",
      "publicClient": false,
      "clientAuthenticatorType": "client-secret",
      "secret": "kong-client-secret",
      "standardFlowEnabled": false,
      "directAccessGrantsEnabled": true,
      "serviceAccountsEnabled": false
    },
    {
      "clientId": "support-agent",
      "enabled": true,
      "protocol": "openid-connect",
      "publicClient": false,
      "clientAuthenticatorType": "client-secret",
      "secret": "support-agent-secret",
      "standardFlowEnabled": false,
      "directAccessGrantsEnabled": true,
      "serviceAccountsEnabled": false
    },
    {
      "clientId": "prototype-agent",
      "enabled": true,
      "protocol": "openid-connect",
      "publicClient": false,
      "clientAuthenticatorType": "client-secret",
      "secret": "prototype-agent-secret",
      "standardFlowEnabled": false,
      "directAccessGrantsEnabled": true,
      "serviceAccountsEnabled": false
    },
    {
      "clientId": "unregistered-agent",
      "enabled": true,
      "protocol": "openid-connect",
      "publicClient": false,
      "clientAuthenticatorType": "client-secret",
      "secret": "unregistered-agent-secret",
      "standardFlowEnabled": false,
      "directAccessGrantsEnabled": true,
      "serviceAccountsEnabled": false
    }
  ]
}
EOF
```

Keycloak takes a few seconds to start.
When it's ready, get an admin token:

```sh
KEYCLOAK_ADMIN_TOKEN=$(curl -s -X POST http://localhost:8081/realms/master/protocol/openid-connect/token \
  -d grant_type=password \
  -d client_id=admin-cli \
  -d username=admin \
  -d password=admin | jq -r .access_token)
```

Import the user and clients into the `master` realm:

```sh
curl -s -X POST http://localhost:8081/admin/realms/master/partialImport \
  -H "Authorization: Bearer $KEYCLOAK_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d @keycloak-actors-import.json
```

The response reports `"added":5`.

#### Export environment variables

Export the Keycloak values this tutorial uses:

```sh
export KEYCLOAK_URL='http://localhost:8081'
export ISSUER='http://localhost:8081/realms/master'
export JWKS_ENDPOINT='http://keycloak:8080/realms/master/protocol/openid-connect/certs'
export TOKEN_ENDPOINT='http://keycloak:8080/realms/master/protocol/openid-connect/token'
export USER_SUBJECT='6f1d5c9e-3b1a-4c53-9a54-0d6f2f6a1b11'
export USER_PASSWORD='dana-password'
export CLIENT_ID='kong'
export CLIENT_SECRET='kong-client-secret'
export APPROVED_AGENT_CLIENT_ID='support-agent'
export APPROVED_AGENT_CLIENT_SECRET='support-agent-secret'
export UNAPPROVED_AGENT_CLIENT_ID='prototype-agent'
export UNAPPROVED_AGENT_CLIENT_SECRET='prototype-agent-secret'
export UNREGISTERED_AGENT_CLIENT_ID='unregistered-agent'
export UNREGISTERED_AGENT_CLIENT_SECRET='unregistered-agent-secret'
```

`KEYCLOAK_URL` uses `localhost` because that's how you reach Keycloak from your machine.
`JWKS_ENDPOINT` and `TOKEN_ENDPOINT` use the `keycloak` container name, because the data plane reaches Keycloak over the shared Docker network.
