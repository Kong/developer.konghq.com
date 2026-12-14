# frozen_string_literal: true

require 'digest'
require 'json'

module Jekyll
  module SkillPages
    class Discovery
      DESCRIPTION_LENGTH = (1..1024)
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
          validate_name!(skill)
          validate_description!(skill)
        end
        validate_unique_names!
      end

      def validate_name!(skill)
        name = skill.name
        return if name.is_a?(String) && name.match?(NAME_PATTERN)

        raise ArgumentError, "Invalid skill name #{name.inspect} in #{skill.folder}"
      end

      def validate_description!(skill)
        description = skill.description
        size = description.is_a?(String) ? description.length : 0
        return if DESCRIPTION_LENGTH.cover?(size)

        raise ArgumentError,
              "Invalid skill description in #{skill.folder}: #{size} characters, " \
              "expected #{DESCRIPTION_LENGTH.min} to #{DESCRIPTION_LENGTH.max}"
      end

      def validate_unique_names!
        @skills.group_by(&:name).each do |name, skills|
          next if skills.one?

          raise ArgumentError, "Duplicate skill name #{name.inspect} in #{skills.map(&:folder).join(' and ')}"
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
        page.data['render_with_liquid'] = false
        page.content = JSON.pretty_generate({ '$schema' => SCHEMA_URL, 'skills' => entries })
        site.pages << page
      end

      def well_known_dir
        @well_known_dir ||= @site.config.dig('well-known', 'skills')
      end
    end
  end
end
