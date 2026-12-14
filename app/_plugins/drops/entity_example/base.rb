# frozen_string_literal: true

require 'securerandom'
require 'forwardable'
require_relative 'utils/schema_type'

module Jekyll
  module Drops
    module EntityExample
      class Base < Liquid::Drop
        extend Forwardable

        WHOLE_PLACEHOLDER = /\A\$\{([\w-]+)\}\z/
        PARTIAL_PLACEHOLDER = /\$\{([\w-]+)\}/

        class VariableDeclaration < Liquid::Drop
          attr_reader :name, :type

          def initialize(name:, type:)
            @name = name
            @type = type
          end
        end

        attr_reader :example

        def_delegators :@example, :variables, :headers, :tags, :product

        def initialize(example:, **options)
          @example = example
          @options = options
        end

        def entity_type
          @entity_type ||= @example.type
        end

        def variable_types
          @variable_types ||= build_variable_types
        end

        def variable_declarations
          @variable_declarations ||= variables.filter_map do |name, definition|
            value = definition['value'].to_s
            next unless value.start_with?('$')

            VariableDeclaration.new(
              name: value.delete_prefix('$').downcase,
              type: variable_types[name] == 'number' ? 'number' : 'string'
            )
          end
        end

        def template
          @template ||= File.expand_path('app/_includes/components/entity_example.md')
        end

        def id
          @id ||= SecureRandom.hex(10)
        end

        def data
          @data ||= @example.data
        end

        def formatted_examples
          @formatted_examples ||= formats.map do |f|
            Drops::EntityExample::FormattedExample.new(
              format: f,
              presenter_class: self.class.name.split('::').last,
              example_drop: self
            )
          end
        end

        def formats
          @formats ||= Jekyll.sites.first.data['entity_examples']['config']['formats'].keys & @example.formats
        end

        private

        def build_variable_types
          types = Hash.new('unknown')
          return types unless @example.respond_to?(:schema) && config_schema

          collect_placeholder_types(data['config'], [], types)
          types
        end

        def config_schema
          @config_schema ||= @example.schema&.dig('properties', 'config')
        end

        def collect_placeholder_types(node, path, types)
          case node
          when Hash then node.each { |key, value| collect_placeholder_types(value, path + [key], types) }
          when Array then node.each_with_index do |value, index|
            collect_placeholder_types(value, path + [index], types)
          end
          when String then record_placeholder_types(node, path, types)
          end
        end

        def record_placeholder_types(value, path, types)
          if (whole = value.match(WHOLE_PLACEHOLDER))
            merge_type(types, whole[1], field_type(path))
          elsif value.match?(PARTIAL_PLACEHOLDER)
            value.scan(PARTIAL_PLACEHOLDER).each { |(name)| merge_type(types, name, 'string') }
          end
        end

        def field_type(path)
          Utils::SchemaType.resolve(config_schema, path)
        end

        def merge_type(types, name, type)
          types[name] = if !types.key?(name) || types[name] == type
                          type
                        else
                          'unknown'
                        end
        end
      end
    end
  end
end
