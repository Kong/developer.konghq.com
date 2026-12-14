# frozen_string_literal: true

require 'digest'
require 'rubygems/package'
require 'tmpdir'
require 'zlib'
require_relative '../../../../spec_helper'

RSpec.describe Jekyll::SkillPages::Discovery do
  let(:site) { JekyllSite.instance }
  let(:skills_repo) { File.expand_path('../../../../fixtures/skills-repo', __dir__) }

  before do
    allow(Jekyll).to receive(:sites).and_return([site])
    allow(ENV).to receive(:[]).and_call_original
    allow(ENV).to receive(:[]).with('SKILLS_REPO_PATH').and_return(skills_repo)
  end

  around do |example|
    original_pages = site.pages.dup
    original_static_files = site.static_files.dup
    original_skills = site.data['skills']
    site.data['skills'] = {}
    example.run
  ensure
    site.pages.replace(original_pages)
    site.static_files.replace(original_static_files)
    site.data['skills'] = original_skills
  end

  def find_index_page
    site.pages.find { |page| page.url == '/.well-known/agent-skills/index.json' }
  end

  let(:index_page) { find_index_page }
  let(:index) { JSON.parse(index_page.content) }
  let(:entries) { index['skills'].to_h { |entry| [entry['name'], entry] } }

  before { Jekyll::SkillPages::Generator.run(site) }

  def written_bytes(url)
    file = site.static_files.find { |static| "/#{static.relative_path}" == url }
    Dir.mktmpdir do |dest|
      file.write(dest)
      File.binread(file.destination(dest))
    end
  end

  def run_generator(repo)
    allow(ENV).to receive(:[]).with('SKILLS_REPO_PATH').and_return(repo)
    site.static_files.reject! { |file| file.relative_path.start_with?('.well-known/agent-skills/') }
    site.pages.reject! { |page| page.url == '/.well-known/agent-skills/index.json' }
    Jekyll::SkillPages::Generator.run(site)
  end

  def write_skill_repo_raw(root, frontmatter, folder: 'my-skill')
    plugin_dir = File.join(root, 'plugins', 'alpha')
    FileUtils.mkdir_p(File.join(plugin_dir, '.claude-plugin'))
    File.write(File.join(plugin_dir, '.claude-plugin', 'plugin.json'), '{"name":"alpha"}')
    skill_dir = File.join(plugin_dir, 'skills', folder)
    FileUtils.mkdir_p(skill_dir)
    File.write(File.join(skill_dir, 'SKILL.md'), "---\n#{frontmatter}\n---\n\nBody.\n")
  end

  def write_skill_repo(root, skills)
    skills.each do |skill|
      plugin_dir = File.join(root, 'plugins', skill.fetch(:plugin, 'alpha'))
      FileUtils.mkdir_p(File.join(plugin_dir, '.claude-plugin'))
      File.write(File.join(plugin_dir, '.claude-plugin', 'plugin.json'), '{"name":"alpha"}')
      skill_dir = File.join(plugin_dir, 'skills', skill.fetch(:folder, 'my-skill'))
      FileUtils.mkdir_p(skill_dir)
      File.write(
        File.join(skill_dir, 'SKILL.md'),
        "---\nname: #{skill[:name].to_json}\ndescription: #{skill.fetch(:description, 'A description.').to_json}\n---\n\nBody.\n"
      )
    end
  end

  def tar_entries(bytes)
    tar = Zlib::GzipReader.new(StringIO.new(bytes)).read
    Gem::Package::TarReader.new(StringIO.new(tar)).map do |entry|
      { path: entry.full_name, type: entry.header.typeflag, mode: entry.header.mode }
    end
  end

  describe 'the index' do
    it 'is published at /.well-known/agent-skills/index.json' do
      expect(index_page).not_to be_nil
    end

    it 'declares the v0.2.0 schema' do
      expect(index['$schema']).to eq('https://schemas.agentskills.io/discovery/0.2.0/schema.json')
    end

    it 'has only the $schema and skills keys' do
      expect(index.keys).to contain_exactly('$schema', 'skills')
    end

    it 'has one entry per skill' do
      expect(index['skills'].map { |entry| entry['name'] }).to contain_exactly('plain-skill', 'ref-skill', 'script-skill')
    end

    it 'gives each entry exactly the v0.2.0 fields' do
      index['skills'].each do |entry|
        expect(entry.keys).to contain_exactly('name', 'type', 'description', 'url', 'digest')
      end
    end

    it 'copies name and description from SKILL.md' do
      expect(entries['plain-skill']['description']).to eq('A skill that has only a SKILL.md file.')
      expect(entries['ref-skill']['description']).to eq('A skill that has a references folder.')
      expect(entries['script-skill']['description']).to eq('A skill that has an executable script.')
    end

    it 'disables Liquid rendering of the index page' do
      expect(index_page.data['render_with_liquid']).to be(false)
    end
  end

  describe 'artifact type' do
    let(:well_known_static_files) do
      site.static_files.select { |file| file.relative_path.start_with?('.well-known/agent-skills/') }
    end

    it 'publishes a skill that has only SKILL.md as skill-md' do
      expect(entries['plain-skill']['type']).to eq('skill-md')
      expect(entries['plain-skill']['url']).to eq('/.well-known/agent-skills/plain-skill/SKILL.md')
    end

    it 'copies the source SKILL.md for a skill-md skill' do
      file = well_known_static_files.find { |static| static.relative_path == '.well-known/agent-skills/plain-skill/SKILL.md' }
      expect(file.path).to eq(File.join(skills_repo, 'plugins/alpha/skills/plain-skill/SKILL.md'))
    end

    it 'publishes a skill that has a references folder as an archive' do
      expect(entries['ref-skill']['type']).to eq('archive')
      expect(entries['ref-skill']['url']).to eq('/.well-known/agent-skills/ref-skill.tar.gz')
    end

    it 'publishes a skill that has a script as an archive' do
      expect(entries['script-skill']['type']).to eq('archive')
      expect(entries['script-skill']['url']).to eq('/.well-known/agent-skills/script-skill.tar.gz')
    end

    it 'registers one file for each skill and none for supporting files' do
      expect(well_known_static_files.map(&:relative_path)).to eq(
        [
          '.well-known/agent-skills/plain-skill/SKILL.md',
          '.well-known/agent-skills/ref-skill.tar.gz',
          '.well-known/agent-skills/script-skill.tar.gz'
        ]
      )
    end
  end

  describe 'archives and digests' do
    let(:ref_archive) { written_bytes(entries['ref-skill']['url']) }
    let(:script_archive) { written_bytes(entries['script-skill']['url']) }

    it 'lists the files of ref-skill at the archive root in order' do
      expect(tar_entries(ref_archive).map { |entry| entry[:path] }).to eq(['SKILL.md', 'references/guide.md'])
    end

    it 'adds only regular files to the archive' do
      expect(tar_entries(ref_archive).map { |entry| entry[:type] }).to eq(%w[0 0])
      expect(tar_entries(script_archive).map { |entry| entry[:type] }).to eq(%w[0 0])
    end

    it 'adds no absolute path and no parent segment' do
      paths = (tar_entries(ref_archive) + tar_entries(script_archive)).map { |entry| entry[:path] }
      expect(paths.grep(%r{\A/})).to eq([])
      expect(paths.grep(%r{(\A|/)\.\.(/|\z)})).to eq([])
    end

    it 'gives an executable script mode 0755 and SKILL.md mode 0644' do
      modes = tar_entries(script_archive).to_h { |entry| [entry[:path], entry[:mode]] }
      expect(modes).to eq('SKILL.md' => 0o644, 'scripts/run.sh' => 0o755)
    end

    it 'gives a non-executable reference file mode 0644' do
      modes = tar_entries(ref_archive).to_h { |entry| [entry[:path], entry[:mode]] }
      expect(modes['references/guide.md']).to eq(0o644)
    end

    it 'formats every digest as sha256 and 64 lowercase hex characters' do
      index['skills'].each do |entry|
        expect(entry['digest']).to match(/\Asha256:[0-9a-f]{64}\z/)
      end
    end

    it 'sets the skill-md digest to the SHA-256 of the written bytes' do
      bytes = written_bytes(entries['plain-skill']['url'])
      expect(entries['plain-skill']['digest']).to eq("sha256:#{Digest::SHA256.hexdigest(bytes)}")
    end

    it 'sets the archive digest to the SHA-256 of the written bytes' do
      expect(entries['ref-skill']['digest']).to eq("sha256:#{Digest::SHA256.hexdigest(ref_archive)}")
      expect(entries['script-skill']['digest']).to eq("sha256:#{Digest::SHA256.hexdigest(script_archive)}")
    end
  end

  describe 'reproducibility' do
    let(:repo_copy) { Dir.mktmpdir }

    after { FileUtils.remove_entry(repo_copy) }

    def build_ref_archive(repo)
      run_generator(repo)
      entry = JSON.parse(find_index_page.content)['skills'].find { |skill| skill['name'] == 'ref-skill' }
      [entry, written_bytes(entry['url'])]
    end

    before { FileUtils.cp_r("#{skills_repo}/.", repo_copy, preserve: true) }

    let(:guide) { File.join(repo_copy, 'plugins/alpha/skills/ref-skill/references/guide.md') }

    it 'gives byte-identical archives for two builds one second apart' do
      _, first = build_ref_archive(repo_copy)
      sleep 1.1
      _, second = build_ref_archive(repo_copy)
      expect(second).to eq(first)
    end

    it 'keeps the bytes when only a source file mtime changes' do
      _, before_touch = build_ref_archive(repo_copy)
      FileUtils.touch(guide, mtime: Time.at(1_500_000_000))
      _, after_touch = build_ref_archive(repo_copy)
      expect(after_touch).to eq(before_touch)
    end

    it 'keeps the bytes when SOURCE_DATE_EPOCH is set' do
      _, without_epoch = build_ref_archive(repo_copy)
      allow(ENV).to receive(:[]).with('SOURCE_DATE_EPOCH').and_return('1700000000')
      _, with_epoch = build_ref_archive(repo_copy)
      expect(with_epoch).to eq(without_epoch)
    end

    it 'changes the bytes and the digest when file content changes' do
      first_entry, first = build_ref_archive(repo_copy)
      File.write(guide, "# Guide\n\nChanged content.\n")
      second_entry, second = build_ref_archive(repo_copy)
      expect(second).not_to eq(first)
      expect(second_entry['digest']).not_to eq(first_entry['digest'])
    end
  end

  describe 'name validation' do
    let(:temp_repo) { Dir.mktmpdir }
    let(:skill_folder) { File.join(temp_repo, 'plugins/alpha/skills/my-skill') }

    after { FileUtils.remove_entry(temp_repo) }

    [
      'deck-gateway',
      'a',
      'k8s-2',
      'a' * 64
    ].each do |name|
      it "builds a skill named #{name.inspect}" do
        write_skill_repo(temp_repo, [{ name: name }])
        expect { run_generator(temp_repo) }.not_to raise_error
      end
    end

    [
      '',
      'a' * 65,
      'Deck-gateway',
      'deck_gateway',
      'deck.gateway',
      'deck gateway',
      'deck,gateway',
      '-deck',
      'deck-',
      'deck--gateway'
    ].each do |name|
      it "fails on a skill named #{name.inspect} and names the folder and the name" do
        write_skill_repo(temp_repo, [{ name: name }])
        expect { run_generator(temp_repo) }.to raise_error(ArgumentError) do |error|
          expect(error.message).to include(skill_folder)
          expect(error.message).to include(name.inspect)
        end
      end
    end

    it 'registers nothing when any skill name is invalid' do
      write_skill_repo(temp_repo, [{ folder: 'good-skill', name: 'good-skill' }, { folder: 'my-skill', name: 'Bad' }])
      expect { run_generator(temp_repo) }.to raise_error(ArgumentError)
      expect(find_index_page).to be_nil
      expect(site.static_files.map(&:relative_path).grep(%r{\A\.well-known/agent-skills/})).to eq([])
    end

    it 'fails on a null name with an error that names the folder' do
      write_skill_repo_raw(temp_repo, "name:\ndescription: A description.\n")
      expect { run_generator(temp_repo) }.to raise_error(ArgumentError, /#{Regexp.escape(skill_folder)}/)
    end

    it 'fails on a non-string name with an error that names the folder' do
      write_skill_repo_raw(temp_repo, "name: 123\ndescription: A description.\n")
      expect { run_generator(temp_repo) }.to raise_error(ArgumentError, /#{Regexp.escape(skill_folder)}/)
    end
  end

  describe 'description validation' do
    let(:temp_repo) { Dir.mktmpdir }
    let(:skill_folder) { File.join(temp_repo, 'plugins/alpha/skills/my-skill') }

    after { FileUtils.remove_entry(temp_repo) }

    [1, 1024].each do |length|
      it "builds a skill whose description has #{length} characters" do
        write_skill_repo(temp_repo, [{ name: 'my-skill', description: 'a' * length }])
        expect { run_generator(temp_repo) }.not_to raise_error
      end
    end

    [0, 1025].each do |length|
      it "fails on a description with #{length} characters and names the folder" do
        write_skill_repo(temp_repo, [{ name: 'my-skill', description: 'a' * length }])
        expect { run_generator(temp_repo) }.to raise_error(ArgumentError, /#{Regexp.escape(skill_folder)}/)
      end
    end

    it 'fails on a null description with an error that names the folder' do
      write_skill_repo_raw(temp_repo, "name: my-skill\ndescription:\n")
      expect { run_generator(temp_repo) }.to raise_error(ArgumentError, /#{Regexp.escape(skill_folder)}/)
    end

    it 'fails on a non-string description with an error that names the folder' do
      write_skill_repo_raw(temp_repo, "name: my-skill\ndescription: 123\n")
      expect { run_generator(temp_repo) }.to raise_error(ArgumentError, /#{Regexp.escape(skill_folder)}/)
    end
  end

  describe 'duplicate names' do
    let(:temp_repo) { Dir.mktmpdir }

    after { FileUtils.remove_entry(temp_repo) }

    it 'fails when two plugins each contain a skill named deck-gateway' do
      write_skill_repo(
        temp_repo,
        [
          { plugin: 'alpha', folder: 'deck-gateway', name: 'deck-gateway' },
          { plugin: 'beta', folder: 'deck-gateway', name: 'deck-gateway' }
        ]
      )
      expect { run_generator(temp_repo) }.to raise_error(ArgumentError) do |error|
        expect(error.message).to include('deck-gateway')
        expect(error.message).to include(File.join(temp_repo, 'plugins/alpha/skills/deck-gateway'))
        expect(error.message).to include(File.join(temp_repo, 'plugins/beta/skills/deck-gateway'))
      end
    end

    it 'fails when one plugin contains two folders with the same skill name' do
      write_skill_repo(
        temp_repo,
        [
          { folder: 'first', name: 'deck-gateway' },
          { folder: 'second', name: 'deck-gateway' }
        ]
      )
      expect { run_generator(temp_repo) }.to raise_error(ArgumentError) do |error|
        expect(error.message).to include('deck-gateway')
        expect(error.message).to include(File.join(temp_repo, 'plugins/alpha/skills/first'))
        expect(error.message).to include(File.join(temp_repo, 'plugins/alpha/skills/second'))
      end
    end
  end
end
