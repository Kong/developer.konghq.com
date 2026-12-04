# frozen_string_literal: true

require 'digest'
require 'json'

module Jekyll
  module SkillPages
    class Discovery
      SCHEMA_URL = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json'

      def self.generate(site, skills)
        new(site, skills).run
      end

      def initialize(site, skills)
        @site = site
        @skills = skills
      end

      def run
        return if @skills.empty?

        index_entries = @skills.map do |skill|
          generate_skill_pages(@site, skill)
          {
            'name' => skill.name,
            'type' => 'skill-md',
            'description' => skill.description,
            'url' => "/#{well_known_dir}/#{skill.slug}/SKILL.md",
            'digest' => "sha256:#{Digest::SHA256.hexdigest(File.binread(File.join(skill.folder, 'SKILL.md')))}"
          }
        end

        generate_index(@site, index_entries)
      end

      def generate_skill_pages(site, skill)
        skill.all_files.each do |relative_path|
          dir = File.join(well_known_dir, skill.slug, File.dirname(relative_path))
          dir = File.join(well_known_dir, skill.slug) if File.dirname(relative_path) == '.'
          filename = File.basename(relative_path)

          site.static_files << Pages::StaticSkillFile.new(
            site, skill.folder, dir, filename, relative_path
          )
        end
      end

      def generate_index(site, entries)
        page = PageWithoutAFile.new(site, site.source, well_known_dir, 'index.json')
        page.data['llm'] = false
        page.data['layout'] = nil
        page.content = JSON.pretty_generate({ '$schema' => SCHEMA_URL, 'skills' => entries })
        site.pages << page
      end

      def well_known_dir
        @well_known_dir ||= @site.config.dig('well-known', 'skills')
      end
    end
  end
end
