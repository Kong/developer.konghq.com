# frozen_string_literal: true

require_relative '../monkey_patch'
require_relative '../component_templates'

module Jekyll
  class RenderKonnectMcpAgentInstructions < Liquid::Tag
    ELIGIBLE_PRODUCTS = %w[gateway ai-gateway event-gateway identity].freeze
    DATA_PLANE_PRODUCTS = %w[gateway ai-gateway event-gateway].freeze

    # True when a page gets the Konnect MCP agent instructions. The /how-to/
    # listing uses the same rule to show its "Try with your agent" badge.
    def self.eligible?(data)
      return false unless data['content_type'] == 'how_to'

      works_on = Array(data['works_on'])

      works_on.include?('konnect') && ELIGIBLE_PRODUCTS.include?(Array(data['products']).first)
    end

    def render(context)
      @context = context
      @page = context.environments.first['page']

      return '' unless self.class.eligible?(@page)

      context.stack do
        context['agent_instructions_product'] = data_plane_product
        ComponentTemplates.fetch('konnect_mcp_agent_instructions', @page['output_format']).render(context)
      end
    end

    private

    def data_plane_product
      Array(@page['products']).find { |product| DATA_PLANE_PRODUCTS.include?(product) }
    end
  end
end

Liquid::Template.register_tag('konnect_mcp_agent_instructions', Jekyll::RenderKonnectMcpAgentInstructions)
