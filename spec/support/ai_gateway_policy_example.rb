# frozen_string_literal: true

require 'yaml'

def ai_gateway_policy_plugin(scopes: %w[global ai-model ai-agent ai-mcp-server], type: 'ai-sanitizer')
  double(
    'ai-gateway policy',
    product: 'ai-gateway',
    slug: 'ai-sanitizer',
    scopes:,
    unreleased?: false,
    min_release: nil,
    schema: Jekyll::Drops::Plugins::AIGWPolicySchema.new(slug: type)
  )
end

def ai_gateway_policy_config_example(file:, scopes: %w[global ai-model ai-agent ai-mcp-server])
  Jekyll::Drops::PolicyConfigExample::AIGateway.new(
    file:,
    plugin: ai_gateway_policy_plugin(scopes:, type: YAML.load_file(file).fetch('type'))
  )
end
