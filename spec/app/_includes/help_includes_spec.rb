# frozen_string_literal: true

RSpec.describe 'generated CLI help includes' do
  {
    'kongctl' => 'app/_includes/kongctl/help/**/*.md',
    'deck' => 'app/_includes/deck/help/**/*.md',
    'kong-harnesses' => 'app/_includes/kong-harnesses/help/**/*.md'
  }.each do |tool, pattern|
    describe "#{tool} help includes" do
      let(:files) { Dir.glob(File.join(PROJECT_ROOT, pattern)).sort }

      def offenders(files)
        files.reject do |file|
          yield File.readlines(file, chomp: true)
        end.map { |file| file.delete_prefix("#{PROJECT_ROOT}/") }
      end

      it 'has help includes to check' do
        expect(files).not_to be_empty
      end

      it 'opens every include with an ansi fence' do
        expect(offenders(files) { |lines| lines.first == '```ansi' }).to be_empty
      end

      it 'ends every include with the no-copy-code tag on the line after the closing fence' do
        expect(offenders(files) { |lines| lines.last(2) == ['```', '{:.no-copy-code}'] }).to be_empty
      end
    end
  end
end
