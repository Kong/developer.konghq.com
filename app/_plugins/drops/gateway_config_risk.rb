# frozen_string_literal: true

require 'json'
require_relative '../filters/titleize'

module Jekyll
  module Drops
    class GatewayConfigRisk < Liquid::Drop # rubocop:disable Style/Documentation
      class Rule < Liquid::Drop # rubocop:disable Style/Documentation
        def initialize(rule) # rubocop:disable Lint/MissingSuper
          @id = rule.fetch('id')
          @message = rule['message']
          @added_in = rule['added_in']
          @description = rule['description']
          @remediation = rule['remediation']
          @fields = rule.fetch('fields', [])
          raise_on_anchor_mismatch
        end

        attr_reader :id, :message, :added_in, :description, :remediation, :fields

        def title
          @title ||= id.titleize
        end

        private

        def raise_on_anchor_mismatch
          slug = Jekyll::Utils.slugify(title)

          return if slug == id

          raise ArgumentError,
                "The anchor of configuration risk rule '#{id}' is '#{slug}', because the heading is " \
                "'#{title}'. The remediation URL points at ##{id}, so the rule id must equal its title slug."
        end
      end

      RULES = JSON.parse(
        File.read(File.expand_path('../../_config-risks/gateway/config-risks.json', __dir__))
      ).fetch('rules', []).freeze

      def rules
        @rules ||= RULES.map { |rule| Rule.new(rule) }
      end
    end
  end
end
