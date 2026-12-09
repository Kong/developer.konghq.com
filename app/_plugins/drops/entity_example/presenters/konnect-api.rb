# frozen_string_literal: true

require_relative '../utils/variable_replacer'
require_relative 'base'

module Jekyll
  module Drops
    module EntityExample
      module Presenters
        module KonnectAPI
          class Base < Presenters::Base
            def url
              @url ||= Utils::VariableReplacer::URL.run(
                url: build_url,
                defaults: default_variables,
                variables: variables
              )
            end

            def data
              @data ||= Utils::VariableReplacer::Data.run(
                data: @example_drop.data,
                variables: variables
              )
            end

            def template_file
              '/components/entity_example/format/konnect-api.md'
            end

            def pat
              @pat ||= variables['pat'] || "#{formats['konnect-api']['variables']['pat']['placeholder']}"
            end

            def missing_variables
              @missing_variables ||= begin
                available_variables = default_variables.except(*targets.keys, 'upstream')
                available_variables.except(*variables.keys).values
              end
            end

            def product
              @product ||= @example_drop.product
            end

            private

            def default_variables
              @default_variables ||=
                case @example_drop.product
                when 'gateway'
                  formats['konnect-api']['variables']
                when 'event-gateway'
                  formats['konnect-api']['event_gateway_variables']
                when 'ai-gateway'
                  formats['konnect-api']['ai_gateway_variables']
                when 'webhook-engine'
                  formats['konnect-api']['webhook_engine_variables']
                else
                  raise ArgumentError, "Unsupported product: #{@example_drop.product}"
                end
            end

            def build_url
              [
                base_url,
                endpoint
              ].join
            end

            def base_url
              @base_url ||= case @example_drop.product
                            when 'gateway'
                              formats['konnect-api']['base_url']
                            when 'event-gateway'
                              formats['konnect-api']['event_gateway_base_url']
                            when 'ai-gateway'
                              formats['konnect-api']['ai_gateway_base_url']
                            when 'webhook-engine'
                              formats['konnect-api']['webhook_engine_base_url']
                            else
                              raise ArgumentError, "Unsupported product: #{@example_drop.product}"
                            end
            end

            def endpoint
              @endpoint ||= case @example_drop.product
                            when 'gateway', 'event-gateway', 'webhook-engine'
                              formats['konnect-api']['endpoints'][entity_type]
                            when 'ai-gateway'
                              formats['konnect-api']['ai_endpoints'][entity_type]
                            else
                              raise ArgumentError, "Unsupported product: #{@example_drop.product}"
                            end
            end
          end

          class Plugin < Base
            def data
              @data ||= Utils::VariableReplacer::Data.run(
                data: @example_drop.data.except(*targets.keys),
                variables: variables
              )
            end

            def variables
              super.merge(@example_drop.target.key => @example_drop.target.value)
            end

            def missing_variables
              @missing_variables ||= begin
                missing = super

                if @example_drop.target.key == 'global'
                  missing
                elsif variables[@example_drop.target.key]
                  missing
                else
                  missing << formats['konnect-api']['variables'][@example_drop.target.key]
                end
              end
            end

            def build_url
              [
                base_url,
                formats['konnect-api']['plugin_endpoints'][@example_drop.target.key]
              ].join
            end
          end

          class EventGatewayPolicy < Base
            def data
              @data ||= Utils::VariableReplacer::Data.run(
                data: @example_drop.data,
                variables: variables
              )
            end

            def default_variables
              @default_variables ||= formats['konnect-api']['event_gateway_variables']
            end

            def build_url
              segments = [base_url]
              segments << if @example_drop.policy_target == 'listener'
                            formats['konnect-api']['policy_endpoints']['listener']
                          else
                            formats['konnect-api']['policy_endpoints'][@example_drop.target.key]
                          end

              segments.join
            end
          end

          class AIGatewayPolicy < Base
          end

          class AIGatewayPolicyAttachment < Base
            def http_method
              'PUT'
            end

            private

            def build_url
              [[base_url, endpoint].join, @example_drop.data['name']].join('/')
            end
          end
        end
      end
    end
  end
end
