# frozen_string_literal: true

require_relative '../../../../../spec_helper'
require_relative '../../../../../../app/_plugins/drops/entity_example/utils/schema_type'

RSpec.describe Jekyll::Drops::EntityExample::Utils::SchemaType do
  describe '.resolve' do
    subject(:resolved) { described_class.resolve(schema, path) }

    context 'with a named property at the top level' do
      let(:schema) { { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'number' } } } }
      let(:path) { %w[port] }

      it { is_expected.to eq('number') }
    end

    context 'with a named property below another named property' do
      let(:schema) do
        {
          'type' => 'object',
          'properties' => {
            'auth' => { 'type' => 'object', 'properties' => { 'header_name' => { 'type' => 'string' } } }
          }
        }
      end
      let(:path) { %w[auth header_name] }

      it { is_expected.to eq('string') }
    end

    context 'with a named property declared as integer' do
      let(:schema) { { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'integer' } } } }
      let(:path) { %w[port] }

      it { is_expected.to eq('number') }
    end

    context 'with an integer property below another named property' do
      let(:schema) do
        {
          'type' => 'object',
          'properties' => {
            'redis' => { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'integer' } } }
          }
        }
      end
      let(:path) { %w[redis port] }

      it { is_expected.to eq('number') }
    end

    context 'with an integer property inside an array item' do
      let(:schema) do
        {
          'type' => 'object',
          'properties' => {
            'targets' => {
              'type' => 'array',
              'items' => { 'type' => 'object', 'properties' => { 'weight' => { 'type' => 'integer' } } }
            }
          }
        }
      end
      let(:path) { ['targets', 0, 'weight'] }

      it { is_expected.to eq('number') }
    end

    context 'with a property inside an array item' do
      let(:schema) do
        {
          'type' => 'object',
          'properties' => {
            'targets' => {
              'type' => 'array',
              'items' => { 'type' => 'object', 'properties' => { 'weight' => { 'type' => 'number' } } }
            }
          }
        }
      end
      let(:path) { ['targets', 0, 'weight'] }

      it { is_expected.to eq('number') }
    end

    context 'with a key the schema does not name but additionalProperties declares' do
      let(:schema) do
        {
          'type' => 'object',
          'properties' => {
            'labels' => { 'type' => 'object', 'additionalProperties' => { 'type' => 'number' } }
          }
        }
      end
      let(:path) { %w[labels anything] }

      it { is_expected.to eq('number') }
    end

    %w[oneOf anyOf allOf].each do |keyword|
      context "with #{keyword} where only one branch declares the field" do
        let(:schema) do
          {
            'type' => 'object',
            keyword => [
              { 'type' => 'object', 'properties' => { 'url' => { 'type' => 'string' } } },
              { 'type' => 'object', 'properties' => { 'other' => { 'type' => 'number' } } }
            ]
          }
        end
        let(:path) { %w[url] }

        it { is_expected.to eq('string') }
      end

      context "with #{keyword} where the declaring branches agree" do
        let(:schema) do
          {
            'type' => 'object',
            keyword => [
              { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'number' } } },
              { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'number' } } }
            ]
          }
        end
        let(:path) { %w[port] }

        it { is_expected.to eq('number') }
      end

      context "with #{keyword} where the declaring branches disagree" do
        let(:schema) do
          {
            'type' => 'object',
            keyword => [
              { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'number' } } },
              { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'string' } } }
            ]
          }
        end
        let(:path) { %w[port] }

        it { is_expected.to eq('unknown') }
      end

      context "with #{keyword} where no branch declares the field" do
        let(:schema) do
          {
            'type' => 'object',
            keyword => [
              { 'type' => 'object', 'properties' => { 'other' => { 'type' => 'string' } } },
              { 'type' => 'object', 'properties' => { 'another' => { 'type' => 'number' } } }
            ]
          }
        end
        let(:path) { %w[url] }

        it { is_expected.to eq('unknown') }
      end
    end

    context 'with a path the schema does not describe' do
      let(:schema) { { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'number' } } } }
      let(:path) { %w[host] }

      it { is_expected.to eq('unknown') }
    end

    context 'with a property that declares no type' do
      let(:schema) { { 'type' => 'object', 'properties' => { 'port' => { 'description' => 'no type' } } } }
      let(:path) { %w[port] }

      it { is_expected.to eq('unknown') }
    end

    context 'with a oneOf branch declaring a field as integer and another as number' do
      let(:schema) do
        {
          'type' => 'object',
          'oneOf' => [
            { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'integer' } } },
            { 'type' => 'object', 'properties' => { 'port' => { 'type' => 'number' } } }
          ]
        }
      end
      let(:path) { %w[port] }

      it { is_expected.to eq('number') }
    end

    context 'with an empty path' do
      let(:schema) { { 'type' => 'number' } }
      let(:path) { [] }

      it { is_expected.to eq('number') }
    end

    context 'with a nil schema' do
      let(:schema) { nil }
      let(:path) { %w[port] }

      it { is_expected.to eq('unknown') }
    end
  end
end
