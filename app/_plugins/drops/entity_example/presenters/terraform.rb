# frozen_string_literal: true

require_relative 'base'

module Jekyll
  module Drops
    module EntityExample
      module Presenters
        module Terraform
          class VariableDeclaration < Liquid::Drop
            attr_reader :name, :type

            def initialize(name:, type:)
              @name = name
              @type = type
            end
          end

          class Base < Presenters::Base
            def data
              @data ||= Utils::VariableReplacer::TerraformData.run(
                data: @example_drop.data,
                variables: variables
              )
            end

            def target
              return nil if @example_drop.target.key == 'global'

              @example_drop.target.key
            end

            def product
              @product ||= @example_drop.product
            end

            def provider_source
              @provider_source ||= if @example_drop.product == 'gateway'
                                     'konnect'
                                   else
                                     'konnect-beta'
                                   end
            end

            def provider
              @provider ||= if @example_drop.product == 'gateway'
                              'konnect_gateway'
                            else
                              'konnect_event_gateway'
                            end
            end

            def resource_name
              "#{provider}_#{entity_type}"
            end

            def terraform_resource_name
              @terraform_resource_name ||= resource_name.gsub('-', '_')
            end

            def render
              tfData = data.clone
              tfData.delete('name')
              output(
                tfData,
                1,
                true,
                "\n"
              )
            end

            def output(object, depth, is_root, eol)
              object.map do |k, v|
                if v.is_a?(Hash)
                  output_hash(k, v, depth, is_root, eol)
                elsif v.is_a?(Array)
                  output_list(k, v, depth)
                else
                  line("#{k} = #{quote(v)}", depth, eol)
                end
              end.join
            end

            def output_hash(key, input, depth, is_root, eol)
              s = ''
              s += "\n" unless is_root
              s += line("#{key} = {", depth, eol)
              s += output(input, depth + 1, false, eol)
              s += line('}', depth, eol)
              s
            end

            def output_hash_in_list(input, depth)
              s = "\n"
              s += line('{', depth + 1)
              s += output(input, depth + 2, false, "\n")
              s + line('}, ', depth + 1)
            end

            def output_list(key, input, depth)
              s = line("#{key} = [", depth, '')
              input.each do |v|
                s += if v.is_a?(Hash)
                       output_hash_in_list(v, depth)
                     elsif v.is_a?(Array)
                       "#{render_inline_list(v)}, "
                     else
                       "#{line(quote(v), depth + 1, '').strip}, "
                     end
              end

              s = s.rstrip.chomp(',')
              s + end_list(input, depth)
            end

            def render_inline_list(input)
              items = input.map do |v|
                if v.is_a?(Array)
                  render_inline_list(v)
                else
                  quote(v)
                end
              end
              "[#{items.join(', ')}]"
            end

            def end_list(input, depth)
              last_line = line(']', depth, "\n")
              return last_line if input.last.is_a?(Hash)

              last_line.lstrip
            end

            def line(input, depth, eol = "\n")
              "#{'  ' * depth}#{input}#{eol}"
            end

            def quote(input)
              return '' if input.nil?

              # Replace patterns like ${env["MY_SECRET"]} or ${env['MY_SECRET']} with var.my_secret
              if input.is_a?(String)
                input = input.gsub(/\$\{env\[\s*["']([^"']+)["']\s*\]\}/) do
                  var_name = Regexp.last_match(1).downcase
                  "var.#{var_name}"
                end
              end

              return input if input.is_a?(String) && input.start_with?('var.')

              return input if ['true', 'false', true, false].include?(input)

              return input if input.is_a?(Numeric)

              return "<<EOF\n#{input.rstrip}\nEOF" if input.include?("\n")

              "\"#{input.gsub('"', '\\"')}\""
            end

            def to_s
              <<~TERRAFORM
                #{render.strip}
              TERRAFORM
            end

            def template_file
              '/components/entity_example/format/terraform.md'
            end

            def variable_declarations
              @variable_declarations ||= variables.map do |name, definition|
                value = definition['value'].to_s
                next unless value.start_with?('$')

                VariableDeclaration.new(
                  name: value.gsub('$', '').downcase,
                  type: @example_drop.variable_types[name] == 'number' ? 'number' : 'string'
                )
              end.compact
            end
          end

          class Plugin < Base
            def data
              @data ||= Utils::VariableReplacer::TerraformData.run(
                data: @example_drop.data.except(*targets.keys),
                variables: variables
              )
            end
          end

          class EventGatewayPolicy < Base
            def terraform_resource_name
              @terraform_resource_name ||= if policy_target == 'listener'
                                             "konnect_event_gateway_#{policy_target}_policy_#{@example_drop.data['type']}"
                                           else
                                             "konnect_event_gateway_#{@example_drop.target.key}_policy_#{@example_drop.data['type']}"
                                           end.gsub('-', '_')
            end

            def policy_target
              @policy_target ||= @example_drop.policy_target
            end

            def entity_type
              "#{@example_drop.policy_target}_policy_#{@example_drop.data['type']}"
            end

            def data
              @data ||= Utils::VariableReplacer::TerraformData.run(
                data: @example_drop.data,
                variables: variables
              )
            end
          end

          class AIGatewayPolicy < Base
            def provider_source
              'konnect'
            end

            def terraform_resource_name
              'konnect_ai_gateway_policy'
            end

            def render
              output(data.except('config'), 1, true, "\n") + jsonencode_config
            end

            def jsonencode_config
              s = line('config = jsonencode({', 1)
              s += output(data['config'], 2, false, "\n")
              s + line('})', 1)
            end
          end

          class AIGatewayPolicyAttachment < Base
            POLICY_RESOURCE_REFERENCE = 'konnect_ai_gateway_policy.my_policy.name'

            def provider_source
              'konnect'
            end

            def terraform_resource_name
              "konnect_ai_gateway_#{entity_type}"
            end

            def render
              output(data.except('policies', 'config'), 1, true, "\n") + jsonencode_config + policies_config
            end

            private

            def jsonencode_config
              return '' unless data['config']

              s = line('config = jsonencode({', 1)
              s += output(data['config'], 2, false, "\n")
              s + line('})', 1)
            end

            def policies_config
              values = data['policies'].map do |policy|
                policy == @example_drop.policy_name ? POLICY_RESOURCE_REFERENCE : quote(policy)
              end
              line("policies = [#{values.join(', ')}]", 1)
            end
          end
        end
      end
    end
  end
end
