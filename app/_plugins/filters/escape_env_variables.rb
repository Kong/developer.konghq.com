# frozen_string_literal: true

module EscapeEnvVariablesFilter
  def escape_env_variables(input, numeric_names = nil)
    escaped = input.gsub(/(\$[A-Z_][A-Z0-9_]*)/, '\'\1\'')

    Array(numeric_names).reduce(escaped) do |text, name|
      text.gsub(%("#{quoted(name)}")) { quoted(name) }
    end
  end

  private

  def quoted(name)
    "'$#{name}'"
  end
end

Liquid::Template.register_filter(EscapeEnvVariablesFilter)
