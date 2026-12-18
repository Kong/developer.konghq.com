# frozen_string_literal: true

RSpec.describe Jekyll::TitleizeFilter do
  let(:filter) { Class.new { include Jekyll::TitleizeFilter }.new }

  describe '#titleize' do
    it 'titleizes a plain slug' do
      expect(filter.titleize('cloud-provider-support-matrix')).to eq('Cloud Provider Support Matrix')
    end

    it 'uppercases the RBAC acronym' do
      expect(filter.titleize('admin-api-rbac-no-tls')).to eq('Admin API RBAC No TLS')
    end

    it 'uppercases the CSP acronym' do
      expect(filter.titleize('kong-manager-csp-not-served')).to eq('Kong Manager CSP Not Served')
    end

    it 'uppercases the CORS acronym' do
      expect(filter.titleize('cors-credentials-any-origin')).to eq('CORS Credentials Any Origin')
    end

    it 'uppercases the OAuth acronym' do
      expect(filter.titleize('postgres-oauth-plain-http')).to eq('Postgres OAuth Plain HTTP')
    end

    it 'keeps the existing OIDC acronym' do
      expect(filter.titleize('oidc-signature-verification-off')).to eq('OIDC Signature Verification Off')
    end
  end
end
