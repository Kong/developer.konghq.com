# frozen_string_literal: true

require_relative '../../../../spec_helper'

RSpec.describe Jekyll::Data::MeshVersion do
  let(:site_data) do
    {
      'products' => {
        'mesh' => {
          'releases' => [
            { 'version' => '3.0.0', 'release' => '3.0', 'latest' => true },
            { 'version' => '2.14.6', 'release' => '2.14' }
          ]
        }
      }
    }
  end
  let(:site) { instance_double(Jekyll::Site, data: site_data) }

  let(:page_class) do
    Class.new do
      attr_reader :data

      def initialize(data)
        @data = data
      end
    end
  end

  let(:products) { ['mesh'] }
  let(:page) { page_class.new({ 'content_type' => 'how_to', 'products' => products, 'latest_release' => 'default' }) }

  subject(:process) { described_class.new(site:, page:, version:).process }

  context 'when MESH_VERSION is unset' do
    let(:version) { nil }

    it 'leaves the product data latest entry in place' do
      process

      expect(page.data['latest_release']).to eq('default')
    end
  end

  context 'when MESH_VERSION names a release' do
    let(:version) { '2.14' }

    it 'renders the override on the page' do
      process

      expect(page.data['latest_release'].number).to eq('2.14')
      expect(page.data['latest_release'].version).to eq('2.14.6')
    end
  end

  context 'when MESH_VERSION names a full version' do
    let(:version) { '2.14.6' }

    it 'matches the release entry' do
      process

      expect(page.data['latest_release'].number).to eq('2.14')
    end
  end

  context 'when MESH_VERSION names a version with no matching release' do
    let(:version) { '9.9' }

    it 'fails the build naming the version' do
      expect { process }.to raise_error(
        Jekyll::Data::MeshVersion::UnknownVersion, /MESH_VERSION=9\.9/
      )
    end
  end

  context 'when the override names the release already marked latest' do
    let(:version) { '3.0' }

    it 'keeps it as the rendered version' do
      process

      expect(page.data['latest_release'].number).to eq('3.0')
    end
  end

  context 'when the page is not a Mesh page' do
    let(:products) { ['gateway'] }
    let(:version) { '9.9' }

    it 'does nothing, so an unknown value cannot break another product' do
      expect { process }.not_to raise_error
      expect(page.data['latest_release']).to eq('default')
    end
  end
end

RSpec.describe 'Jekyll::Data::MeshVersion environment input' do
  let(:site_data) do
    { 'products' => { 'mesh' => { 'releases' => [
      { 'version' => '3.0.0', 'release' => '3.0', 'latest' => true },
      { 'version' => '2.14.6', 'release' => '2.14' }
    ] } } }
  end
  let(:site) { instance_double(Jekyll::Site, data: site_data) }
  let(:page) { instance_double(Jekyll::Page, data: { 'products' => ['mesh'], 'latest_release' => 'default' }) }

  around do |example|
    previous = ENV.fetch('MESH_VERSION', nil)
    ENV['MESH_VERSION'] = mesh_version
    example.run
  ensure
    ENV['MESH_VERSION'] = previous
  end

  context 'with MESH_VERSION set in the environment' do
    let(:mesh_version) { '2.14' }

    it 'renders the override' do
      Jekyll::Data::MeshVersion.new(site:, page:).process

      expect(page.data['latest_release'].number).to eq('2.14')
    end
  end

  context 'with MESH_VERSION unset in the environment' do
    let(:mesh_version) { nil }

    it 'leaves the existing version' do
      Jekyll::Data::MeshVersion.new(site:, page:).process

      expect(page.data['latest_release']).to eq('default')
    end
  end
end
