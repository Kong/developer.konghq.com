# frozen_string_literal: true

RSpec.describe Jekyll::RenderGatewayConfigRisk do
  let(:rules) do
    [
      {
        'id' => 'tls-certificate-verify-off',
        'scope' => 'scope-sentinel',
        'added_in' => '3.17.0.0',
        'message' => 'The configuration does not enforce TLS server certificate verification',
        'description' => "Kong does not enforce TLS server certificate verification.\n\n" \
                         "Services without `tls_verify` do not verify.\n",
        'remediation' => "Set `tls_certificate_verify = on`.\n\n- Add the CA certificates.\n- Restart Kong.\n",
        'remediation_url' => 'https://example.test/remediation-url-sentinel'
      },
      {
        'id' => 'cors-credentials-any-origin',
        'scope' => 'scope-sentinel',
        'added_in' => '3.17.0.0',
        'message' => 'The plugin configuration allows credentials for any origin',
        'description' => "A CORS plugin allows credentials.\n",
        'remediation' => "Set `config.origins` to the exact origins.\n",
        'remediation_url' => 'https://example.test/remediation-url-sentinel',
        'target' => { 'plugin' => 'target-plugin-sentinel' },
        'fields' => [
          { 'name' => 'config.credentials', 'cel_type' => 'bool' },
          { 'name' => 'config.origins', 'cel_type' => 'list<string>' }
        ],
        'condition' => 'condition-sentinel'
      }
    ]
  end

  let(:template) { '{% gateway_config_risk %}' }
  let(:render_page) { { 'output_format' => 'markdown' } }

  before { stub_const('Jekyll::Drops::GatewayConfigRisk::RULES', rules) }

  subject(:rendered) { render_liquid(template, page: render_page) }

  let(:markdown) do
    <<~MARKDOWN.chomp
      ## TLS Certificate Verify Off

      **Issue**: The configuration does not enforce TLS server certificate verification

      **Added in**: 3.17.0.0

      **Description**:

      Kong does not enforce TLS server certificate verification.

      Services without `tls_verify` do not verify.

      **Remediation**:

      Set `tls_certificate_verify = on`.

      - Add the CA certificates.
      - Restart Kong.

      ## CORS Credentials Any Origin

      **Issue**: The plugin configuration allows credentials for any origin

      **Added in**: 3.17.0.0

      **Description**:

      A CORS plugin allows credentials.

      **Remediation**:

      Set `config.origins` to the exact origins.

      **Fields**:

      ```
      config.credentials  bool
      config.origins  list<string>
      ```
    MARKDOWN
  end

  it 'renders the rules in file order, with the agreed keys in order' do
    expect(rendered).to eq(markdown)
  end

  it 'renders no fenced block for a rule without fields' do
    expect(rendered.split(/^## /)[1]).not_to include('```')
  end

  it 'renders no scope, remediation_url, condition, or target value' do
    expect(rendered).not_to include('scope-sentinel')
    expect(rendered).not_to include('remediation-url-sentinel')
    expect(rendered).not_to include('target-plugin-sentinel')
    expect(rendered).not_to include('condition-sentinel')
  end

  context 'when the page is the html format' do
    let(:render_page) { { 'output_format' => 'html' } }

    it 'renders the same markdown, which kramdown converts' do
      expect(rendered).to eq(markdown)
    end
  end
end
