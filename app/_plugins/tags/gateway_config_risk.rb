# frozen_string_literal: true

require_relative '../monkey_patch'
require_relative '../component_templates'

module Jekyll
  class RenderGatewayConfigRisk < Liquid::Tag # rubocop:disable Style/Documentation
    def render(context)
      @page = context.environments.first['page']

      context.stack do
        context['config'] = Drops::GatewayConfigRisk.new
        ComponentTemplates.fetch('gateway_config_risk', 'markdown').render(context).strip
      end
    end
  end
end

Liquid::Template.register_tag('gateway_config_risk', Jekyll::RenderGatewayConfigRisk)
