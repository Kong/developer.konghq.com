# frozen_string_literal: true

require 'rubygems/package'
require 'stringio'
require 'zlib'

module Jekyll
  module SkillPages
    module ArchiveBuilder
      FIXED_MTIME = Time.at(0).utc
      EXECUTABLE_MODE = 0o755
      REGULAR_MODE = 0o644

      def self.build(skill)
        gzip(tar(skill))
      end

      def self.gzip(tar_bytes)
        buffer = StringIO.new
        buffer.set_encoding(Encoding::BINARY)
        writer = Zlib::GzipWriter.new(buffer)
        writer.mtime = FIXED_MTIME
        writer.write(tar_bytes)
        writer.finish
        buffer.string
      end

      def self.tar(skill)
        buffer = StringIO.new
        buffer.set_encoding(Encoding::BINARY)
        write_tar(buffer, skill)
        buffer.string
      end

      def self.write_tar(io, skill)
        Gem::Package::TarWriter.new(io) do |tar|
          skill.all_files.each do |relative_path|
            source = File.join(skill.folder, relative_path)
            mode = File.executable?(source) ? EXECUTABLE_MODE : REGULAR_MODE
            tar.add_file(relative_path, mode, FIXED_MTIME) { |entry| entry.write(File.binread(source)) }
          end
        end
      end
    end
  end
end
