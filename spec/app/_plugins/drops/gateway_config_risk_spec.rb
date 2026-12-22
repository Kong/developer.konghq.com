# frozen_string_literal: true

RSpec.describe Jekyll::Drops::GatewayConfigRisk do
  let(:rule) do
    {
      'id' => 'cors-credentials-any-origin',
      'scope' => 'entity',
      'added_in' => '3.17.0.0',
      'message' => 'The plugin configuration allows credentials for any origin',
      'description' => "A CORS plugin allows credentials.\n",
      'remediation' => "Set `config.origins` to the exact origins.\n",
      'remediation_url' => 'https://developer.konghq.com/gateway/configuration-risks/#cors-credentials-any-origin',
      'target' => { 'plugin' => 'cors' },
      'fields' => [
        { 'name' => 'config.credentials', 'cel_type' => 'bool' },
        { 'name' => 'config.origins', 'cel_type' => 'list<string>' }
      ],
      'condition' => 'config.credentials'
    }
  end

  let(:rules) { [rule] }

  before { stub_const('Jekyll::Drops::GatewayConfigRisk::RULES', rules) }

  subject(:drop) { described_class.new }

  describe '#rules' do
    it 'returns one Rule per stored rule' do
      expect(drop.rules.map(&:id)).to eq(['cors-credentials-any-origin'])
    end

    it 'keeps the rules in file order' do
      stub_const('Jekyll::Drops::GatewayConfigRisk::RULES',
                 [rule, rule.merge('id' => 'tls-certificate-verify-off')])

      expect(drop.rules.map(&:id)).to eq(%w[cors-credentials-any-origin tls-certificate-verify-off])
    end
  end

  describe Jekyll::Drops::GatewayConfigRisk::Rule do
    subject(:rule_drop) { described_class.new(rule) }

    it { expect(rule_drop.id).to eq('cors-credentials-any-origin') }
    it { expect(rule_drop.title).to eq('CORS Credentials Any Origin') }
    it { expect(rule_drop.message).to eq('The plugin configuration allows credentials for any origin') }
    it { expect(rule_drop.added_in).to eq('3.17.0.0') }
    it { expect(rule_drop.description).to eq("A CORS plugin allows credentials.\n") }
    it { expect(rule_drop.remediation).to eq("Set `config.origins` to the exact origins.\n") }
    it { expect(rule_drop.fields).to eq(rule['fields']) }

    context 'when the rule has no fields' do
      let(:rule) do
        {
          'id' => 'tls-certificate-verify-off',
          'scope' => 'node',
          'added_in' => '3.17.0.0',
          'message' => 'The configuration does not enforce TLS server certificate verification',
          'description' => "Kong does not enforce it.\n",
          'remediation' => "Set `tls_certificate_verify = on`.\n",
          'remediation_url' => 'https://developer.konghq.com/gateway/configuration-risks/#tls-certificate-verify-off'
        }
      end

      it { expect(rule_drop.fields).to be_empty }
    end

    describe 'anchor guard' do
      it 'accepts an id that continues with a letter' do
        expect(described_class.new(rule.merge('id' => 'id-xa')).id).to eq('id-xa')
      end

      it 'accepts an id that continues with a digit' do
        expect(described_class.new(rule.merge('id' => 'id-x2')).id).to eq('id-x2')
      end

      it 'accepts an id that continues with a hyphen and text' do
        expect(described_class.new(rule.merge('id' => 'id-x-y')).id).to eq('id-x-y')
      end

      it 'accepts the real rule id shape' do
        rule_drop = described_class.new(rule.merge('id' => 'admin-api-public-no-rbac'))

        expect(rule_drop.id).to eq('admin-api-public-no-rbac')
        expect(rule_drop.title).to eq('Admin API Public No RBAC')
      end

      it 'raises when the id has an underscore' do
        expect { described_class.new(rule.merge('id' => 'admin_listen')) }
          .to raise_error(/admin_listen.*admin-listen/)
      end

      it 'raises when the id has a dot' do
        expect { described_class.new(rule.merge('id' => 'id.x')) }
          .to raise_error(/id\.x.*id-x/)
      end

      it 'raises when the id has a comma then text' do
        expect { described_class.new(rule.merge('id' => 'id-x,y')) }
          .to raise_error(/id-x,y.*id-x-y/)
      end

      it 'raises when the id has a space then text' do
        expect { described_class.new(rule.merge('id' => 'id x')) }
          .to raise_error(/id x.*id-x/)
      end

      it 'raises when the id has a double hyphen' do
        expect { described_class.new(rule.merge('id' => 'id--y')) }
          .to raise_error(/id--y.*id-y/)
      end

      it 'raises when the id has an ampersand' do
        expect { described_class.new(rule.merge('id' => 'id-x&y')) }
          .to raise_error(/id-x&y.*id-x-y/)
      end
    end
  end
end

RSpec.describe 'Jekyll::Drops::GatewayConfigRisk against the shipped rules file' do
  subject(:rules) { Jekyll::Drops::GatewayConfigRisk.new.rules }

  it 'loads the rules the page renders' do
    expect(rules).not_to be_empty
  end

  it 'anchors every shipped rule at its id' do
    rules.each do |rule|
      expect(Jekyll::Utils.slugify(rule.title)).to eq(rule.id)
    end
  end
end
