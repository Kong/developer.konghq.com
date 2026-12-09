# frozen_string_literal: true

RSpec.describe 'components/entity_example/format/snippets/konnect-api.md' do
  before { stub_entity_examples_config! }

  let(:drop) { Jekyll::EntityExampleBlock::Base.make_for(example: example, product: product, schema: schema).to_drop }
  let(:schema) { nil }

  subject(:rendered) do
    render_liquid(
      '{% include components/entity_example/format/snippets/konnect-api.md presenter=presenter %}',
      locals: { 'presenter' => presenter }
    )
  end

  context 'gateway product, no variables' do
    let(:product) { 'gateway' }
    let(:example) do
      YAML.load(<<~YAML)
        type: route
        data:
          name: example-route
          paths:
            - /mock
        formats:
          - konnect-api
      YAML
    end
    let(:presenter) { Jekyll::Drops::EntityExample::Presenters::KonnectAPI::Base.new(example_drop: drop) }

    it 'falls back to the KONNECT_TOKEN placeholder for the PAT' do
      expect(rendered).to eq(<<~'MD')
        ```bash
        curl -X POST https://{region}.api.konghq.com/v2/control-planes/{controlPlaneId}/core-entities/routes/ \
            --header "accept: application/json" \
            --header "Content-Type: application/json" \
            --header "Authorization: Bearer $KONNECT_TOKEN" \
            --data '
            {
              "name": "example-route",
              "paths": [
                "/mock"
              ]
            }
            '
        ```
      MD
    end
  end

  context 'gateway product, plugin type with a declared variable' do
    let(:product) { 'gateway' }
    let(:example) do
      YAML.load(<<~YAML)
        type: plugin
        data:
          name: ai-proxy
          config:
            route_type: llm/v1/chat
            auth:
              header_name: Authorization
              header_value: "Bearer ${key}"
            model:
              provider: openai
              name: gpt-5.1
              options:
                max_tokens: 512
                temperature: 1.0
        variables:
          key:
            value: $OPENAI_API_KEY
            description: The API key to use to connect to OpenAI.
        formats:
          - konnect-api
      YAML
    end
    let(:presenter) { Jekyll::Drops::EntityExample::Presenters::KonnectAPI::Plugin.new(example_drop: drop) }

    it 'substitutes the variable and quotes it in the body' do
      expect(rendered).to eq(<<~'MD')
        ```bash
        curl -X POST https://{region}.api.konghq.com/v2/control-planes/{controlPlaneId}/core-entities/plugins/ \
            --header "accept: application/json" \
            --header "Content-Type: application/json" \
            --header "Authorization: Bearer $KONNECT_TOKEN" \
            --data '
            {
              "name": "ai-proxy",
              "config": {
                "route_type": "llm/v1/chat",
                "auth": {
                  "header_name": "Authorization",
                  "header_value": "Bearer '$OPENAI_API_KEY'"
                },
                "model": {
                  "provider": "openai",
                  "name": "gpt-5.1",
                  "options": {
                    "max_tokens": 512,
                    "temperature": 1.0
                  }
                }
              }
            }
            '
        ```
      MD
    end
  end

  context 'gateway product, plugin type with a numeric field declared as a variable' do
    let(:product) { 'gateway' }
    let(:schema) do
      {
        'properties' => {
          'config' => {
            'type' => 'object',
            'properties' => {
              'host' => { 'type' => 'string' },
              'port' => { 'type' => 'number' }
            }
          }
        }
      }
    end
    let(:example) do
      YAML.load(<<~YAML)
        type: plugin
        data:
          name: ai-sanitizer
          config:
            port: "${port}"
            host: "${host}"
        variables:
          port:
            value: $SANITIZER_SERVICE_PORT
          host:
            value: $SANITIZER_SERVICE_HOST
        formats:
          - konnect-api
      YAML
    end
    let(:presenter) { Jekyll::Drops::EntityExample::Presenters::KonnectAPI::Plugin.new(example_drop: drop) }

    it 'renders the numeric field without JSON double quotes and the string field with them' do
      expect(rendered).to include(%("port": '$SANITIZER_SERVICE_PORT'))
      expect(rendered).to include(%("host": "'$SANITIZER_SERVICE_HOST'"))
    end
  end

  context 'ai-gateway product, no variables' do
    let(:product) { 'ai-gateway' }
    let(:example) do
      YAML.load(<<~YAML)
        type: model
        data:
          display_name: my-gpt-4o
          name: my-gpt-4o
          type: model
          capabilities:
            - generate
          formats:
            - type: openai
          policies: []
          targets:
            - name: gpt-4o
              provider: my-openai-account
              config:
                type: openai
          config:
            route:
              paths:
                - /v1
              model:
                body_param: model
                values:
                  - my-gpt-4o
            logging:
              payloads: false
        formats:
          - konnect-api
      YAML
    end
    let(:presenter) { Jekyll::Drops::EntityExample::Presenters::KonnectAPI::Base.new(example_drop: drop) }

    it 'builds the ai-gateway url with the AIGatewayId placeholder' do
      expect(rendered).to eq(<<~'MD')
        ```bash
        curl -X POST https://{region}.api.konghq.com/v1/ai-gateways/{AIGatewayId}/models \
            --header "accept: application/json" \
            --header "Content-Type: application/json" \
            --header "Authorization: Bearer $KONNECT_TOKEN" \
            --data '
            {
              "display_name": "my-gpt-4o",
              "name": "my-gpt-4o",
              "type": "model",
              "capabilities": [
                "generate"
              ],
              "formats": [
                {
                  "type": "openai"
                }
              ],
              "policies": [],
              "targets": [
                {
                  "name": "gpt-4o",
                  "provider": "my-openai-account",
                  "config": {
                    "type": "openai"
                  }
                }
              ],
              "config": {
                "route": {
                  "paths": [
                    "/v1"
                  ],
                  "model": {
                    "body_param": "model",
                    "values": [
                      "my-gpt-4o"
                    ]
                  }
                },
                "logging": {
                  "payloads": false
                }
              }
            }
            '
        ```
      MD
    end
  end

  context 'ai-gateway product, model-provider type with a declared variable' do
    let(:product) { 'ai-gateway' }
    let(:example) do
      YAML.load(<<~YAML)
        type: model-provider
        data:
          display_name: OpenAI Production
          name: my-openai-account
          type: openai
          config:
            auth:
              type: basic
              headers:
                - name: Authorization
                  value: "${key}"
        variables:
          key:
            value: $OPENAI_API_KEY
            description: The API key used to connect to OpenAI.
        formats:
          - konnect-api
      YAML
    end
    let(:presenter) { Jekyll::Drops::EntityExample::Presenters::KonnectAPI::Base.new(example_drop: drop) }

    it 'substitutes the ${key} placeholder and quotes it in the body' do
      expect(rendered).to eq(<<~'MD')
        ```bash
        curl -X POST https://{region}.api.konghq.com/v1/ai-gateways/{AIGatewayId}/model-providers \
            --header "accept: application/json" \
            --header "Content-Type: application/json" \
            --header "Authorization: Bearer $KONNECT_TOKEN" \
            --data '
            {
              "display_name": "OpenAI Production",
              "name": "my-openai-account",
              "type": "openai",
              "config": {
                "auth": {
                  "type": "basic",
                  "headers": [
                    {
                      "name": "Authorization",
                      "value": "'$OPENAI_API_KEY'"
                    }
                  ]
                }
              }
            }
            '
        ```
      MD
    end
  end

  context 'ai-gateway product, policy type' do
    let(:example_file) do
      File.join(PROJECT_ROOT, 'spec/fixtures/app/_ai_gateway_policies/ai-sanitizer/examples/sanitize-pii.yml')
    end

    let(:config_example) { ai_gateway_policy_config_example(file: example_file) }

    let(:presenter) do
      example = config_example.examples.detect { |e| e.target.key == target_key }
      example.formatted_examples.detect { |fe| fe.format == 'konnect-api' }.presenter
    end

    context 'with a global target' do
      let(:target_key) { 'global' }

      it 'renders a POST to the policies endpoint with global true' do
        expect(rendered).to eq(<<~'MD')
          ```bash
          curl -X POST https://{region}.api.konghq.com/v1/ai-gateways/{AIGatewayId}/policies \
              --header "accept: application/json" \
              --header "Content-Type: application/json" \
              --header "Authorization: Bearer $KONNECT_TOKEN" \
              --data '
              {
                "name": "pii-sanitizer",
                "display_name": "PII Sanitizer",
                "type": "ai-sanitizer",
                "enabled": true,
                "condition": "model.name == \"gpt-4o\"",
                "config": {
                  "patterns": [
                    "email",
                    "phone"
                  ],
                  "fail_on_error": true,
                  "thresholds": {
                    "redaction": {
                      "score": 0.9,
                      "actions": [
                        "redact",
                        "log"
                      ]
                    }
                  },
                  "providers": {
                    "openai": {
                      "model": "gpt-4o"
                    }
                  }
                },
                "global": true
              }
              '
          ```
        MD
      end
    end

    context 'with an ai-model target' do
      let(:target_key) { 'ai-model' }

      it 'renders a POST to the policies endpoint with global false' do
        expect(rendered).to eq(<<~'MD')
          ```bash
          curl -X POST https://{region}.api.konghq.com/v1/ai-gateways/{AIGatewayId}/policies \
              --header "accept: application/json" \
              --header "Content-Type: application/json" \
              --header "Authorization: Bearer $KONNECT_TOKEN" \
              --data '
              {
                "name": "pii-sanitizer",
                "display_name": "PII Sanitizer",
                "type": "ai-sanitizer",
                "enabled": true,
                "condition": "model.name == \"gpt-4o\"",
                "config": {
                  "patterns": [
                    "email",
                    "phone"
                  ],
                  "fail_on_error": true,
                  "thresholds": {
                    "redaction": {
                      "score": 0.9,
                      "actions": [
                        "redact",
                        "log"
                      ]
                    }
                  },
                  "providers": {
                    "openai": {
                      "model": "gpt-4o"
                    }
                  }
                },
                "global": false
              }
              '
          ```
        MD
      end
    end
  end

  context 'ai-gateway product, policy attachment' do
    before { allow(Jekyll).to receive(:sites).and_return([JekyllSite.instance]) }

    let(:example_file) do
      File.join(PROJECT_ROOT, 'spec/fixtures/app/_ai_gateway_policies/ai-sanitizer/examples/sanitize-pii.yml')
    end

    let(:config_example) { ai_gateway_policy_config_example(file: example_file) }

    let(:presenter) do
      example = config_example.examples.detect { |e| e.target.key == 'ai-model' }
      example.attach_example.formatted_examples.detect { |fe| fe.format == 'konnect-api' }.presenter
    end

    it 'renders a PUT to the model update endpoint with the composed policies' do
      expect(rendered).to eq(<<~'MD')
        ```bash
        curl -X PUT https://{region}.api.konghq.com/v1/ai-gateways/{AIGatewayId}/models/my-gpt-4o \
            --header "accept: application/json" \
            --header "Content-Type: application/json" \
            --header "Authorization: Bearer $KONNECT_TOKEN" \
            --data '
            {
              "display_name": "my-gpt-4o",
              "name": "my-gpt-4o",
              "type": "model",
              "capabilities": [
                "generate"
              ],
              "formats": [
                {
                  "type": "openai"
                }
              ],
              "policies": [
                "pii-sanitizer"
              ],
              "targets": [
                {
                  "name": "gpt-4o",
                  "provider": "my-openai-account",
                  "config": {
                    "type": "openai"
                  }
                }
              ],
              "config": {
                "route": {
                  "paths": [
                    "/v1"
                  ],
                  "model": {
                    "body_param": "model",
                    "values": [
                      "my-gpt-4o"
                    ]
                  }
                },
                "logging": {
                  "payloads": false
                }
              }
            }
            '
        ```
      MD
    end
  end

  context 'event-gateway product, no variables' do
    let(:product) { 'event-gateway' }
    let(:example) do
      YAML.load(<<~YAML)
        type: backend_cluster
        data:
          name: example-backend-cluster
          bootstrap_servers:
            - "host:9092"
          authentication:
            type: anonymous
          insecure_allow_anonymous_virtual_cluster_auth: true
          tls:
            insecure_skip_verify: false
        formats:
          - konnect-api
      YAML
    end
    let(:presenter) { Jekyll::Drops::EntityExample::Presenters::KonnectAPI::Base.new(example_drop: drop) }

    it 'builds the event-gateway url with the eventGatewayId placeholder' do
      expect(rendered).to eq(<<~'MD')
        ```bash
        curl -X POST https://{region}.api.konghq.com/v1/event-gateways/{eventGatewayId}/backend-clusters \
            --header "accept: application/json" \
            --header "Content-Type: application/json" \
            --header "Authorization: Bearer $KONNECT_TOKEN" \
            --data '
            {
              "name": "example-backend-cluster",
              "bootstrap_servers": [
                "host:9092"
              ],
              "authentication": {
                "type": "anonymous"
              },
              "insecure_allow_anonymous_virtual_cluster_auth": true,
              "tls": {
                "insecure_skip_verify": false
              }
            }
            '
        ```
      MD
    end
  end
end
