# frozen_string_literal: true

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

  let(:index_page) { site.pages.find { |page| page.url == '/.well-known/agent-skills/index.json' } }
  let(:index) { JSON.parse(index_page.content) }
  let(:entries) { index['skills'].to_h { |entry| [entry['name'], entry] } }

  before { Jekyll::SkillPages::Generator.run(site) }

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
  end
end
