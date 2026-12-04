# frozen_string_literal: true

require 'digest'
require 'json'

module Jekyll
  module SkillPages
    class Discovery
      NAME_PATTERN = /\A(?!-)(?!.*--)[a-z0-9-]{1,64}(?<!-)\z/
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

        validate_skills!
        index_entries = @skills.map { |skill| index_entry(skill) }

        generate_index(@site, index_entries)
      end

      def validate_skills!
        @skills.each do |skill|
          next if skill.name.match?(NAME_PATTERN)

          raise ArgumentError, "Invalid skill name #{skill.name.inspect} in #{skill.folder}"
        end
      end

      def index_entry(skill)
        type, digest = skill_md?(skill) ? publish_skill_md(skill) : publish_archive(skill)
        {
          'name' => skill.name,
          'type' => type,
          'description' => skill.description,
          'url' => url_for(skill),
          'digest' => "sha256:#{digest}"
        }
      end

      def skill_md?(skill)
        skill.all_files == ['SKILL.md']
      end

      def url_for(skill)
        if skill_md?(skill)
          "/#{well_known_dir}/#{skill.name}/SKILL.md"
        else
          "/#{well_known_dir}/#{skill.name}.tar.gz"
        end
      end

      def publish_skill_md(skill)
        @site.static_files << Pages::StaticSkillFile.new(
          @site, skill.folder, File.join(well_known_dir, skill.name), 'SKILL.md', 'SKILL.md'
        )
        ['skill-md', Digest::SHA256.hexdigest(File.binread(File.join(skill.folder, 'SKILL.md')))]
      end

      def publish_archive(skill)
        file = Pages::GeneratedFile.new(@site, well_known_dir, "#{skill.name}.tar.gz", ArchiveBuilder.build(skill))
        @site.static_files << file
        ['archive', file.sha256]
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
