# frozen_string_literal: true

require 'digest'

module Jekyll
  module SkillPages
    module Pages
      class GeneratedFile < Jekyll::StaticFile
        def self.digests
          @digests ||= {}
        end

        def initialize(site, dest_dir, name, bytes)
          super(site, site.source, dest_dir, name)
          @bytes = bytes
        end

        def sha256
          @sha256 ||= Digest::SHA256.hexdigest(@bytes)
        end

        def modified_time
          Time.at(0)
        end

        def modified?
          self.class.digests[path] != sha256
        end

        def write(dest)
          dest_path = destination(dest)
          return false if File.exist?(dest_path) && !modified?

          self.class.digests[path] = sha256
          FileUtils.mkdir_p(File.dirname(dest_path))
          File.binwrite(dest_path, @bytes)
          true
        end
      end
    end
  end
end
