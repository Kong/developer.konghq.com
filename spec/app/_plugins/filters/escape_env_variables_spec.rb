# frozen_string_literal: true

RSpec.describe EscapeEnvVariablesFilter do
  let(:filter) { Class.new { include EscapeEnvVariablesFilter }.new }
  let(:numeric_names) { %w[SANITIZER_SERVICE_PORT] }

  describe '#escape_env_variables' do
    context 'with no numeric names' do
      it 'wraps every environment reference in shell single quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT",\n)

        expect(filter.escape_env_variables(json))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT'",\n))
      end
    end

    context 'with a whole-value reference on a numeric field' do
      it 'drops the JSON double quotes and keeps the shell single quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": '$SANITIZER_SERVICE_PORT',\n))
      end
    end

    context 'with a whole-value reference on a string field' do
      it 'keeps the JSON double quotes around the escaped reference' do
        json = %(  "host": "$SANITIZER_SERVICE_HOST",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "host": "'$SANITIZER_SERVICE_HOST'",\n))
      end
    end

    context 'with a reference on a numeric field inside a longer string' do
      it 'keeps the JSON double quotes' do
        json = %(  "url": "http://$SANITIZER_SERVICE_HOST",\n)

        expect(filter.escape_env_variables(json, %w[SANITIZER_SERVICE_HOST]))
          .to eq(%(  "url": "http://'$SANITIZER_SERVICE_HOST'",\n))
      end
    end

    context 'with a numeric name that a longer value continues with a letter' do
      it 'does not drop the JSON double quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORTx",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT'x",\n))
      end
    end

    context 'with a numeric name that a longer value continues with a digit' do
      it 'does not drop the JSON double quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT2",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT2'",\n))
      end
    end

    context 'with a numeric name that a longer value continues with a hyphen' do
      it 'does not drop the JSON double quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT-2",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT'-2",\n))
      end
    end

    context 'with a numeric name that a longer value continues with an underscore' do
      it 'does not drop the JSON double quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT_2",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT_2'",\n))
      end
    end

    context 'with a numeric name that a longer value continues with a dot' do
      it 'does not drop the JSON double quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT.2",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT'.2",\n))
      end
    end

    context 'with a numeric name that a longer value continues after a comma' do
      it 'does not drop the JSON double quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT, 2",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT', 2",\n))
      end
    end

    context 'with a numeric name that a longer value continues after a space' do
      it 'does not drop the JSON double quotes' do
        json = %(  "port": "$SANITIZER_SERVICE_PORT 2",\n)

        expect(filter.escape_env_variables(json, numeric_names))
          .to eq(%(  "port": "'$SANITIZER_SERVICE_PORT' 2",\n))
      end
    end
  end
end
