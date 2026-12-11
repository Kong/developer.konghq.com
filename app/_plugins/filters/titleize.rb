# frozen_string_literal: true

require 'active_support/core_ext/string/inflections'

ActiveSupport::Inflector.inflections do |inflect|
  inflect.acronym 'API'
  inflect.acronym 'CORS'
  inflect.acronym 'CSP'
  inflect.acronym 'HTTP'
  inflect.acronym 'mTLS'
  inflect.acronym 'OAuth'
  inflect.acronym 'OIDC'
  inflect.acronym 'OSS'
  inflect.acronym 'PDK'
  inflect.acronym 'RBAC'
  inflect.acronym 'TLS'
  inflect.acronym 'kubectl'
  inflect.acronym 'OpenShift'
  inflect.acronym 'systemd'
  inflect.acronym 'StatsD'
  inflect.acronym 'GraphQL'
  inflect.acronym 'DB'
end

module Jekyll
  module TitleizeFilter
    def titleize(input)
      input.titleize
    end
  end
end

Liquid::Template.register_filter(Jekyll::TitleizeFilter)
