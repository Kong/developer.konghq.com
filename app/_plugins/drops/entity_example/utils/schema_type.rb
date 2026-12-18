# frozen_string_literal: true

module Jekyll
  module Drops
    module EntityExample
      module Utils
        module SchemaType
          COMPOSITION_KEYWORDS = %w[oneOf anyOf allOf].freeze
          UNKNOWN = 'unknown'
          TYPE_ALIASES = { 'integer' => 'number' }.freeze

          def self.resolve(schema, path)
            return UNKNOWN unless schema.is_a?(Hash)
            return normalize(schema['type']) if path.empty?

            COMPOSITION_KEYWORDS.each do |keyword|
              result = resolve_composition(schema[keyword], path)
              return result unless result.nil?
            end

            resolve_segment(schema, path)
          end

          def self.normalize(type)
            TYPE_ALIASES.fetch(type, type) || UNKNOWN
          end

          def self.resolve_composition(branches, path)
            return nil unless branches.is_a?(Array)

            declared = branches.map { |branch| resolve(branch, path) }.reject { |type| type == UNKNOWN }
            return UNKNOWN if declared.empty?

            declared.uniq.length == 1 ? declared.first : UNKNOWN
          end

          def self.resolve_segment(schema, path)
            head, *rest = path
            properties = schema['properties']

            return resolve(properties[head], rest) if properties.is_a?(Hash) && properties.key?(head)
            return resolve(schema['items'], rest) if head.is_a?(Integer) && schema['items'].is_a?(Hash)
            return resolve(schema['additionalProperties'], rest) if schema['additionalProperties'].is_a?(Hash)

            UNKNOWN
          end

          private_class_method :resolve_composition, :resolve_segment, :normalize
        end
      end
    end
  end
end
