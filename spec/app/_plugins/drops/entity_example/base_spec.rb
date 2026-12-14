# frozen_string_literal: true

RSpec.describe Jekyll::Drops::EntityExample::Base do
  before { stub_entity_examples_config! }

  def drop_for(example, schema: nil)
    Jekyll::EntityExampleBlock::Base.make_for(example:, product: 'gateway', schema:).to_drop
  end

  let(:schema) do
    {
      'properties' => {
        'config' => {
          'type' => 'object',
          'properties' => {
            'port' => { 'type' => 'number' },
            'timeout' => { 'type' => 'integer' },
            'host' => { 'type' => 'string' },
            'url' => { 'type' => 'string' }
          }
        }
      }
    }
  end

  def block(config, variables)
    {
      'type' => 'plugin',
      'data' => { 'name' => 'ai-sanitizer', 'config' => config },
      'variables' => variables,
      'formats' => %w[terraform]
    }
  end

  describe '#variable_types' do
    it 'gives a whole-value placeholder on a number field the number type' do
      drop = drop_for(block({ 'port' => '${port}' }, { 'port' => { 'value' => '$PORT' } }), schema:)

      expect(drop.variable_types['port']).to eq('number')
    end

    it 'gives a whole-value placeholder on a string field the string type' do
      drop = drop_for(block({ 'host' => '${host}' }, { 'host' => { 'value' => '$HOST' } }), schema:)

      expect(drop.variable_types['host']).to eq('string')
    end

    it 'gives a whole-value placeholder on an integer field the number type' do
      drop = drop_for(block({ 'timeout' => '${timeout}' }, { 'timeout' => { 'value' => '$TIMEOUT' } }), schema:)

      expect(drop.variable_types['timeout']).to eq('number')
    end

    it 'gives every placeholder inside a longer string the string type' do
      config = { 'url' => 'http://${host}:${port}' }
      variables = { 'host' => { 'value' => '$HOST' }, 'port' => { 'value' => '$PORT' } }
      drop = drop_for(block(config, variables), schema:)

      expect(drop.variable_types['host']).to eq('string')
      expect(drop.variable_types['port']).to eq('string')
    end

    it 'gives a variable that feeds fields of different types the unknown type' do
      config = { 'port' => '${value}', 'host' => '${value}' }
      drop = drop_for(block(config, { 'value' => { 'value' => '$VALUE' } }), schema:)

      expect(drop.variable_types['value']).to eq('unknown')
    end

    it 'gives a variable no leaf references the unknown type' do
      drop = drop_for(
        block({ 'port' => '${port}' },
              { 'port' => { 'value' => '$PORT' }, 'other' => { 'value' => '$OTHER' } }), schema:
      )

      expect(drop.variable_types['other']).to eq('unknown')
    end

    it 'gives every variable the unknown type when the block carries no schema' do
      drop = drop_for(block({ 'port' => '${port}' }, { 'port' => { 'value' => '$PORT' } }))

      expect(drop.variable_types['port']).to eq('unknown')
    end

    it 'gives every variable the unknown type for an Event Gateway policy example' do
      plugin = double('event-gateway policy', product: 'event-gateway', slug: 'acl', policy_target: 'virtual_cluster',
                                              phases: ['consume'], unreleased?: false, min_release: nil)
      file = File.join(PROJECT_ROOT, 'spec/fixtures/app/_event_gateway_policies/acl/examples/with-variables.yml')
      config_example = Jekyll::Drops::PolicyConfigExample::EventGateway.new(file:, plugin:)

      expect(config_example.examples.first.variable_types['principal']).to eq('unknown')
    end
  end
end
