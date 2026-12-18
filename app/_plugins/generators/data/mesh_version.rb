# frozen_string_literal: true

module Jekyll
  module Data
    # Overrides the version rendered into Mesh pages, so an unreleased Mesh
    # version can be tested. The harness scrapes a running site, so the
    # override has to change what the build renders; a container environment
    # variable would never reach the page or the Helm chart version.
    #
    # Matching is on `release` ("3.0") or `version` ("3.0.0"), the two forms a
    # Mesh page and its install script each read from the same release entry.
    class MeshVersion
      PRODUCT = 'mesh'

      class UnknownVersion < StandardError; end

      attr_reader :site, :page

      def initialize(site:, page:, version: ENV.fetch('MESH_VERSION', nil))
        @site = site
        @page = page
        @version = version
      end

      def process
        return unless mesh_page?
        return if @version.nil? || @version.empty?

        page.data['latest_release'] = Drops::Release.new(release)
      end

      private

      def mesh_page?
        page.data.fetch('products', []).include?(PRODUCT) &&
          page.data.key?('latest_release')
      end

      def release
        @release ||= releases.find do |candidate|
          [candidate['release'], candidate['version']].compact.map(&:to_s).include?(@version)
        end || raise(UnknownVersion, unknown_version_message)
      end

      def unknown_version_message
        known = releases.flat_map { |r| [r['release'], r['version']] }.compact.uniq.join(', ')
        "MESH_VERSION=#{@version} does not match any Mesh release in " \
          "app/_data/products/#{PRODUCT}.yml (known: #{known})"
      end

      def releases
        @releases ||= site.data.dig('products', PRODUCT, 'releases') || []
      end
    end
  end
end
