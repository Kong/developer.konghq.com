# frozen_string_literal: true

require_relative '../utils/variable_replacer'

module Jekyll
  module Drops
    module EntityExample
      module Presenters
        class Base < Liquid::Drop
          def initialize(example_drop:)
            @example_drop = example_drop
          end

          def entity_type
            @entity_type ||= @example_drop.entity_type
          end

          def variables
            @variables ||= @example_drop.variables
          end

          def numeric_env_names
            @numeric_env_names ||= numeric_variable_values
          end

          private

          def numeric_variable_values
            variables.group_by { |_, definition| variable_value(definition) }.filter_map do |value, entries|
              next unless value.start_with?('$')
              next unless entries.map { |name, _| @example_drop.variable_types[name] }.uniq == ['number']

              value.delete_prefix('$')
            end
          end

          def variable_value(definition)
            definition.is_a?(Hash) ? definition['value'].to_s : ''
          end

          def site
            @site ||= Jekyll.sites.first
          end

          def entity_examples_config
            @entity_examples_config ||= site.data['entity_examples']['config']
          end

          def formats
            @formats ||= entity_examples_config['formats']
          end

          def targets
            @targets ||= entity_examples_config['targets']
          end
        end
      end
    end
  end
end
