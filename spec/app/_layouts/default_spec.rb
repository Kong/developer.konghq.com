# frozen_string_literal: true

require_relative '../../spec_helper'

RSpec.describe 'app/_layouts/default.html' do # rubocop:disable RSpec/DescribeClass
  before { allow(Jekyll).to receive(:sites).and_return([JekyllSite.instance]) }

  let(:site) { JekyllSite.instance }

  let(:page_dir) { 'plugins' }

  let(:extra_page_data) { {} }

  let(:page) do
    Jekyll::PageWithoutAFile.new(site, site.source, page_dir, 'index.html').tap do |p|
      p.data.merge!(
        {
          'layout' => 'default',
          'title' => 'Kong Developer',
          'llm' => false,
          'edit_and_issue_links' => false,
          'get_help' => false
        }.merge(extra_page_data)
      )
    end
  end

  def render_default_layout
    layout = site.layouts['default']
    payload = site.site_payload
    payload['page'] = page.data.merge('url' => page.url)
    payload['content'] = '<main>fixture home page</main>'

    info = { registers: { site: site, page: payload['page'] }, strict_filters: true, strict_variables: false }
    context = Liquid::Context.new([payload], {}, info[:registers], true)
    Liquid::Template.parse(layout.content, line_numbers: true).render!(context)
  end

  def rendered_head
    Capybara::Node::Simple.new(render_default_layout)
  end

  def json_ld_blocks
    rendered_head.all('head script[type="application/ld+json"]', visible: :all).map { |node| JSON.parse(node.text) }
  end

  let(:site_wide_blocks) do
    json_ld_blocks.select { |block| block['@graph']&.any? { |node| node['@type'] == 'Organization' } }
  end

  let(:product_blocks) do
    json_ld_blocks.select { |block| block['@graph']&.any? { |node| node['@type'] == 'WebPage' } }
  end

  let(:content_blocks) do
    json_ld_blocks.reject { |block| block.key?('@graph') || block['@type'] == 'BreadcrumbList' }
  end

  def graph_nodes(type)
    site_wide_blocks.flat_map { |block| block['@graph'] }.select { |node| node['@type'] == type }
  end

  def json_objects(value)
    case value
    when Hash then [value] + value.values.flat_map { |nested| json_objects(nested) }
    when Array then value.flat_map { |nested| json_objects(nested) }
    else []
    end
  end

  describe 'site-wide block' do
    let(:organization) { graph_nodes('Organization').first }
    let(:web_site) { graph_nodes('WebSite').first }
    let(:location_streets) do
      organization['location'].to_h { |place| [place['name'], place['address']['streetAddress']] }
    end

    shared_examples 'a page with one site-wide block' do
      it 'renders one block with one Organization node and one WebSite node' do
        expect(site_wide_blocks.size).to eq(1)
        expect(site_wide_blocks.first['@context']).to eq('https://schema.org')
        expect(site_wide_blocks.first['@graph'].map { |node| node['@type'] }).to eq(%w[Organization WebSite])
      end
    end

    context 'on a page with a content type' do
      let(:extra_page_data) { { 'content_type' => 'how_to' } }

      it_behaves_like 'a page with one site-wide block'
    end

    context 'on the homepage' do
      let(:page_dir) { '' }

      it_behaves_like 'a page with one site-wide block'

      it 'renders no BreadcrumbList block' do
        expect(json_ld_blocks.none? { |block| block['@type'] == 'BreadcrumbList' }).to be(true)
      end
    end

    context 'on a page without a content type' do
      it_behaves_like 'a page with one site-wide block'
    end

    it 'states the publisher identity' do
      expect(organization['@id']).to eq('https://konghq.com/#organization')
      expect(organization['name']).to eq('Kong')
      expect(organization['legalName']).to eq('Kong Inc.')
      expect(organization['url']).to eq('https://konghq.com')
    end

    it 'states the marketing logo' do
      expect(organization['logo']).to eq(
        '@type' => 'ImageObject',
        'url' => 'https://assets.prd.mktg.konghq.com/images/2026/03/69c44d0c-kong-logo-headshot.png',
        'caption' => 'Kong logo'
      )
    end

    it 'does not state an email or an alternate name' do
      expect(organization).not_to have_key('email')
      expect(organization).not_to have_key('alternateName')
    end

    it 'lists the five marketing profiles in order' do
      expect(organization['sameAs']).to eq([
                                             'https://github.com/kong',
                                             'https://www.linkedin.com/company/konghq',
                                             'https://x.com/kong',
                                             'https://www.youtube.com/@KongInc',
                                             'https://www.facebook.com/konginc/'
                                           ])
    end

    it 'does not list the footer-only profiles' do
      expect(organization['sameAs']).not_to include('https://www.instagram.com/thekonghq/')
      expect(organization['sameAs']).not_to include('https://www.meetup.com/topics/kong/all')
    end

    it 'keeps the accented place names' do
      expect(location_streets['Kong Milan']).to eq('Piazza Città di Lombardia 1')
      expect(location_streets['Kong Budapest']).to eq('Király utca 26, District VI')
    end

    it 'contains no mis-encoded text' do
      block_text = rendered_head.all('head script[type="application/ld+json"]', visible: :all).first.text

      expect(block_text).not_to include('Ã')
      expect(block_text).not_to include('â€')
    end

    it 'renders the Organization node from the data file unchanged' do
      expect(organization).to eq(site.data['structured_data']['organization'])
    end

    it 'states the WebSite values' do
      expect(web_site['@id']).to eq('https://developer.konghq.com/#website')
      expect(web_site['name']).to eq('Kong Developer')
      expect(web_site['url']).to eq('https://developer.konghq.com/')
      expect(web_site['inLanguage']).to eq('en')
      expect(web_site['publisher']).to eq('@id' => 'https://konghq.com/#organization')
    end

    it 'states no description or image on the WebSite' do
      expect(web_site).not_to have_key('description')
      expect(web_site).not_to have_key('image')
    end
  end

  it 'advertises the security advisories feed with its absolute URL and title' do
    link = rendered_head.find('head link[rel="alternate"][type="application/rss+xml"]', visible: :all)
    expect(link['href']).to eq('https://developer.konghq.com/feeds/security-advisories.xml')
    expect(link['title']).to eq('Kong Security Advisories')
  end

  describe 'content block' do
    context 'on an API page' do
      let(:extra_page_data) { { 'content_type' => 'api' } }

      it 'uses APIReference' do
        expect(content_blocks.map { |block| block['@type'] }).to eq(['APIReference'])
      end

      it 'references the publisher and the site by @id only' do
        expect(content_blocks.first['publisher']).to eq('@id' => 'https://konghq.com/#organization')
        expect(content_blocks.first['isPartOf']).to eq('@id' => 'https://developer.konghq.com/#website')
      end
    end

    context 'on a how-to page' do
      let(:extra_page_data) { { 'content_type' => 'how_to' } }

      it 'uses TechArticle' do
        expect(content_blocks.map { |block| block['@type'] }).to eq(['TechArticle'])
      end
    end

    context 'on a reference page' do
      let(:extra_page_data) { { 'content_type' => 'reference' } }

      it 'uses TechArticle' do
        expect(content_blocks.map { |block| block['@type'] }).to eq(['TechArticle'])
      end
    end

    context 'on a landing page' do
      let(:extra_page_data) { { 'content_type' => 'landing_page' } }

      it 'uses TechArticle' do
        expect(content_blocks.map { |block| block['@type'] }).to eq(['TechArticle'])
      end
    end

    context 'on a page without a content type' do
      it 'renders no content block' do
        expect(content_blocks).to be_empty
      end
    end

    context 'on a noindex reference page' do
      let(:extra_page_data) { { 'content_type' => 'reference', 'seo_noindex' => true } }

      it 'renders no content block' do
        expect(content_blocks).to be_empty
      end

      it 'still renders the site-wide block' do
        expect(site_wide_blocks.size).to eq(1)
      end
    end

    context 'on a page with a breadcrumb trail and a content type' do
      let(:extra_page_data) do
        { 'content_type' => 'how_to', 'breadcrumbs' => ['/support/how-to-upgrade/'] }
      end

      before do
        Jekyll::Data::Breadcrumbs.new(site: site, page: page, build_filter: Jekyll::BuildFilter.new(env: {})).process
      end

      it 'emits three separate script elements, each with the schema.org context' do
        expect(json_ld_blocks.map { |block| block['@type'] })
          .to contain_exactly(nil, 'BreadcrumbList', 'TechArticle')
        expect(site_wide_blocks.size).to eq(1)
        expect(rendered_head.all('head script[type="application/ld+json"]', visible: :all).size).to eq(3)
        expect(json_ld_blocks.map { |block| block['@context'] }.uniq).to eq(['https://schema.org'])
      end
    end

    context 'on a how-to with a title, description, and canonical URL' do
      let(:page_dir) { 'ai-gateway/aggregate-mcp-tools' }
      let(:extra_page_data) do
        {
          'content_type' => 'how_to',
          'title' => 'Aggregate MCP tools from multiple AI MCP Server entities',
          'description' => 'Aggregate tools from several MCP servers.'
        }
      end
      let(:article) { content_blocks.first }

      it 'states the page values' do
        expect(article['headline']).to eq('Aggregate MCP tools from multiple AI MCP Server entities')
        expect(article['description']).to eq('Aggregate tools from several MCP servers.')
        expect(article['url']).to eq('https://developer.konghq.com/ai-gateway/aggregate-mcp-tools/')
        expect(article['inLanguage']).to eq('en')
      end

      it 'states no image' do
        expect(article).not_to have_key('image')
      end

      it 'references the publisher and the site by @id only' do
        expect(article['publisher']).to eq('@id' => 'https://konghq.com/#organization')
        expect(article['isPartOf']).to eq('@id' => 'https://developer.konghq.com/#website')
      end

      it 'states no @id of its own' do
        expect(article).not_to have_key('@id')
      end
    end

    context 'on a page whose canonical URL differs from its URL' do
      let(:extra_page_data) do
        { 'content_type' => 'reference', 'canonical_url' => '/gateway/latest/reference/' }
      end

      it 'publishes the canonical URL' do
        expect(content_blocks.first['url']).to eq('https://developer.konghq.com/gateway/latest/reference/')
      end
    end

    context 'on a how-to page with no description' do
      let(:extra_page_data) { { 'content_type' => 'how_to' } }

      it 'renders a content block with no description key' do
        expect(content_blocks.size).to eq(1)
        expect(content_blocks.first).not_to have_key('description')
      end
    end
  end

  describe 'shared node references' do
    let(:extra_page_data) { { 'content_type' => 'how_to' } }
    let(:objects) { json_objects(json_ld_blocks) }
    let(:graph_ids) { site_wide_blocks.flat_map { |block| block['@graph'] }.map { |node| node['@id'] } }

    it 'renders exactly one Organization object on the page' do
      expect(objects.count { |object| object['@type'] == 'Organization' }).to eq(1)
    end

    it 'names the Organization elsewhere only by @id reference' do
      references = objects.select { |object| object['@id'] == 'https://konghq.com/#organization' && object.size == 1 }

      expect(references.size).to eq(2)
    end

    it 'resolves every reference to a node in the site-wide block' do
      reference_ids = objects.select { |object| object.keys == ['@id'] }.map { |object| object['@id'] }

      expect(reference_ids.uniq).to contain_exactly('https://konghq.com/#organization',
                                                     'https://developer.konghq.com/#website')
      expect(graph_ids).to include(*reference_ids)
    end
  end

  describe 'product block' do
    let(:extra_page_data) { { 'content_type' => 'landing_page' } }
    let(:product_graph) { product_blocks.first['@graph'] }
    let(:web_page) { product_graph.find { |node| node['@type'] == 'WebPage' } }
    let(:software) { product_graph.find { |node| node['@type'] == 'SoftwareApplication' } }
    let(:block_texts) do
      rendered_head.all('head script[type="application/ld+json"]', visible: :all).map(&:text)
    end

    shared_examples 'a product landing page' do |url:, name:, software_id:, offers:|
      it 'renders one product block with one WebPage node and one SoftwareApplication node' do
        expect(product_blocks.size).to eq(1)
        expect(product_blocks.first['@context']).to eq('https://schema.org')
        expect(product_graph.map { |node| node['@type'] }).to eq(%w[WebPage SoftwareApplication])
      end

      it 'renders the site-wide block and no TechArticle or APIReference block' do
        expect(site_wide_blocks.size).to eq(1)
        expect(json_ld_blocks.map { |block| block['@type'] }).not_to include('TechArticle', 'APIReference')
      end

      it 'points the WebPage node at the product' do
        expect(web_page).to eq(
          '@type' => 'WebPage',
          '@id' => "#{url}#webpage",
          'url' => url,
          'name' => name,
          'isPartOf' => { '@id' => 'https://developer.konghq.com/#website' },
          'publisher' => { '@id' => 'https://konghq.com/#organization' },
          'about' => { '@id' => software_id }
        )
        expect(web_page).not_to have_key('mainEntity')
      end

      it 'reuses the marketing identity on the SoftwareApplication node' do
        expect(software['@id']).to eq(software_id)
        expect(software['name']).to eq(name)
        expect(software['publisher']).to eq('@id' => 'https://konghq.com/#organization')
      end

      it 'states offers only where supplied' do
        if offers
          expect(software['offers']).to include('price' => '0', 'priceCurrency' => 'USD')
        else
          expect(software).not_to have_key('offers')
        end
      end

      it 'states no rating, review, or version' do
        expect(software).not_to have_key('aggregateRating')
        expect(software).not_to have_key('review')
        expect(software).not_to have_key('softwareVersion')
      end

      it 'uses no en dash or em dash in the site-wide or product blocks' do
        expect(block_texts.join).not_to match(/[\u2013\u2014]/)
      end

      it 'resolves every shared reference to the site-wide block' do
        reference_ids = json_objects(product_graph).select { |object| object.keys == ['@id'] }.map { |object| object['@id'] }
        graph_ids = site_wide_blocks.first['@graph'].map { |node| node['@id'] }

        expect(reference_ids - [software_id]).to all(satisfy { |id| graph_ids.include?(id) })
      end
    end

    context 'on gateway' do
      let(:page_dir) { 'gateway' }

      it_behaves_like 'a product landing page',
                      url: 'https://developer.konghq.com/gateway/',
                      name: 'Kong Gateway',
                      software_id: 'https://konghq.com/products/kong-gateway#software',
                      offers: true

      it 'keeps the marketing apostrophe in the description' do
        expect(software['description']).to start_with("The world\u2019s most adopted open source API gateway.")
      end
    end

    context 'on konnect' do
      let(:page_dir) { 'konnect' }

      it_behaves_like 'a product landing page',
                      url: 'https://developer.konghq.com/konnect/',
                      name: 'Kong Konnect',
                      software_id: 'https://konghq.com/products/kong-konnect#software',
                      offers: false
    end

    context 'on ai-gateway' do
      let(:page_dir) { 'ai-gateway' }

      it_behaves_like 'a product landing page',
                      url: 'https://developer.konghq.com/ai-gateway/',
                      name: 'Kong AI Gateway',
                      software_id: 'https://konghq.com/products/kong-ai-gateway#software',
                      offers: false
    end

    context 'on insomnia' do
      let(:page_dir) { 'insomnia' }

      it_behaves_like 'a product landing page',
                      url: 'https://developer.konghq.com/insomnia/',
                      name: 'Kong Insomnia',
                      software_id: 'https://konghq.com/products/kong-insomnia#software',
                      offers: true
    end

    context 'on a noindex product page' do
      let(:page_dir) { 'gateway' }
      let(:extra_page_data) { { 'content_type' => 'landing_page', 'seo_noindex' => true } }

      it 'renders no product block' do
        expect(product_blocks).to be_empty
      end
    end

    {
      'another landing page' => 'deck',
      'a page under a product landing page' => 'gateway/install',
      'a name that continues with a letter' => 'gatewayx',
      'a name that continues with a digit' => 'gateway1',
      'a name that continues with a hyphen' => 'gateway-x',
      'a name that continues with an underscore' => 'gateway_x',
      'a name that continues with a dot' => 'gateway.x',
      'a name that continues with a comma then text' => 'gateway,x',
      'a name that continues with a space then text' => 'gateway x'
    }.each do |description, dir|
      context "on #{description} (#{dir})" do
        let(:page_dir) { dir }

        it 'renders no product block and keeps the TechArticle' do
          expect(product_blocks).to be_empty
          expect(content_blocks.map { |block| block['@type'] }).to eq(['TechArticle'])
        end
      end
    end
  end

  describe 'escaping and rendering' do
    context 'on a support article whose title contains double quotes' do
      let(:extra_page_data) do
        {
          'content_type' => 'support',
          'title' => 'HTTP 413 "Configuration does not fit in LMDB database" error when posting a declarative configuration in DB-less mode'
        }
      end

      it 'publishes the title with both quotes intact' do
        expect(content_blocks.first['headline'])
          .to eq('HTTP 413 "Configuration does not fit in LMDB database" error when posting a declarative configuration in DB-less mode')
      end
    end

    context 'on a page with a breadcrumb trail that names a quoted title' do
      let(:extra_page_data) do
        { 'content_type' => 'how_to', 'breadcrumbs' => ['/support/error-configuration-does-not-fit-in-kong-cache/'] }
      end

      before do
        Jekyll::Data::Breadcrumbs.new(site: site, page: page, build_filter: Jekyll::BuildFilter.new(env: {})).process
      end

      it 'publishes the breadcrumb name with both quotes intact' do
        breadcrumb_list = json_ld_blocks.find { |block| block['@type'] == 'BreadcrumbList' }

        expect(breadcrumb_list['itemListElement'].first['position']).to eq(1)
        expect(breadcrumb_list['itemListElement'].first['name'])
          .to eq('HTTP 413 "Configuration does not fit in LMDB database" error when posting a declarative configuration in DB-less mode')
      end
    end

    context 'with a description that contains a backslash (synthetic)' do
      let(:extra_page_data) do
        { 'content_type' => 'how_to', 'description' => 'A path such as C:\\kong\\config' }
      end

      it 'round-trips the description unchanged' do
        expect(content_blocks.first['description']).to eq('A path such as C:\\kong\\config')
      end
    end

    context 'with a site variable in the title' do
      let(:extra_page_data) do
        { 'content_type' => 'reference', 'title' => '{{site.base_gateway}} configuration reference' }
      end

      it 'publishes the resolved title' do
        expect(content_blocks.first['headline']).to eq('Kong Gateway configuration reference')
        expect(content_blocks.first['headline']).not_to include('{{')
      end
    end

    context 'with a site variable in the description' do
      let(:extra_page_data) do
        { 'content_type' => 'reference', 'description' => 'Configure {{site.konnect_short_name}} control planes.' }
      end

      it 'publishes the resolved description' do
        expect(content_blocks.first['description']).to eq('Configure Konnect control planes.')
        expect(content_blocks.first['description']).not_to include('{{')
      end
    end

    context 'on a page with a breadcrumb trail that resolves a site variable' do
      let(:extra_page_data) do
        { 'content_type' => 'how_to', 'breadcrumbs' => ['/support/how-to-upgrade/'] }
      end

      before do
        Jekyll::Data::Breadcrumbs.new(site: site, page: page, build_filter: Jekyll::BuildFilter.new(env: {})).process
      end

      it 'publishes each crumb with its resolved name and absolute item' do
        breadcrumb_list = json_ld_blocks.find { |block| block['@type'] == 'BreadcrumbList' }
        first, second = breadcrumb_list['itemListElement']

        expect(first['name']).to eq('How to upgrade Kong Gateway')
        expect(first['item']).to eq('https://developer.konghq.com/support/how-to-upgrade/')
        expect(second['name']).to eq('Kong Developer')
        expect(second['item']).to eq('https://developer.konghq.com/plugins/')
      end
    end
  end

  context 'on a how-to page' do
    let(:page_dir) { 'ai-gateway/aggregate-mcp-tools' }
    let(:extra_page_data) do
      {
        'content_type' => 'how_to',
        'title' => 'Aggregate MCP tools from multiple AI MCP Server entities',
        'title_tag' => 'Aggregate MCP tools from multiple AI MCP Server entities | Kong Docs',
        'description' => 'Aggregate tools from several MCP servers.',
        'canonical_url' => '/ai-gateway/aggregate-mcp-tools/'
      }
    end

    it 'keeps the search metadata the layout publishes today' do
      expect(rendered_head.find('head title', visible: :all).text)
        .to eq('Aggregate MCP tools from multiple AI MCP Server entities | Kong Docs')
      expect(rendered_head.find('head meta[name="description"]', visible: :all)['content'])
        .to eq('Aggregate tools from several MCP servers.')
      expect(rendered_head.find('head meta[property="og:image"]', visible: :all)['content'])
        .to eq('https://developer.konghq.com/assets/images/thumbnail.png')
      expect(rendered_head.find('head link[rel="canonical"]', visible: :all)['href'])
        .to eq('https://developer.konghq.com/ai-gateway/aggregate-mcp-tools/')
    end
  end
end
