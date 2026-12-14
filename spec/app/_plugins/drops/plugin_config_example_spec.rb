# frozen_string_literal: true

require 'tempfile'

RSpec.describe Jekyll::Drops::PluginConfigExample do
  before { stub_entity_examples_config! }

  def example_file(config, variables = { 'port' => { 'value' => '$SANITIZER_SERVICE_PORT' } })
    file = Tempfile.new(['example', '.yaml'])
    file.write(YAML.dump({ 'title' => 'Example', 'description' => 'Example', 'weight' => 100,
                           'config' => config, 'variables' => variables, 'tools' => %w[konnect-api terraform] }))
    file.close
    file.path
  end

  def config_example(file:, schema:)
    plugin = double(
      'plugin',
      schema_name: 'ai-sanitizer',
      targets: %w[global],
      schema:
    )
    described_class.new(file:, plugin:)
  end

  let(:schema) do
    Jekyll::Drops::Plugins::Schema.new(
      release: instance_double(Jekyll::Drops::Release, number: '3.16'),
      plugin: instance_double(Jekyll::PluginPages::Plugin, slug: 'ai-sanitizer', third_party?: false)
    )
  end

  let(:config) { { 'port' => '${port}', 'host' => 'localhost' } }

  def presenter_for(example, format)
    example.formatted_examples.detect { |formatted| formatted.format == format }.presenter
  end

  describe 'a numeric field fed by a variable' do
    subject(:example) { config_example(file: example_file(config), schema:).examples.first }

    it 'declares the Terraform variable as a number' do
      declaration = presenter_for(example, 'terraform').variable_declarations.first

      expect(declaration.name).to eq('sanitizer_service_port')
      expect(declaration.type).to eq('number')
    end

    it 'renders the Konnect API body without JSON quotes around the numeric reference' do
      presenter = presenter_for(example, 'konnect-api')
      rendered = render_liquid(
        '{% include components/entity_example/format/snippets/konnect-api.md presenter=presenter %}',
        locals: { 'presenter' => presenter }
      )

      expect(rendered).to include(%("port": '$SANITIZER_SERVICE_PORT'))
    end
  end

  describe 'a plugin with no schema' do
    subject(:example) do
      plugin = double('plugin', schema_name: 'ai-sanitizer', targets: %w[global], schema: nil)
      described_class.new(file: example_file(config), plugin:).examples.first
    end

    it 'still builds the example and declares the Terraform variable as a string' do
      declaration = presenter_for(example, 'terraform').variable_declarations.first

      expect(declaration.name).to eq('sanitizer_service_port')
      expect(declaration.type).to eq('string')
    end
  end
end
