# frozen_string_literal: true

RSpec.describe '{% include header.html %} configuration menu mount' do
  before { allow(Jekyll).to receive(:sites).and_return([JekyllSite.instance]) }

  let(:html) { Capybara::Node::Simple.new(render_liquid('{% include header.html %}')) }

  let(:available_regions) do
    JekyllSite.instance.data['konnect_api_request']['available_regions']
  end

  it 'lists the site region codes on the configuration menu mount' do
    mount = html.find('.configuration-menu-mount')

    expect(mount['data-regions'].split(',')).to eq(available_regions)
    expect(mount['data-regions']).to eq('au,eu,us,in,sg')
  end
end
