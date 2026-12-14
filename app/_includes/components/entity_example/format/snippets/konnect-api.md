```bash
curl -X {{ include.presenter.http_method | default: 'POST' }} {{ include.presenter.url }} \
    --header "accept: application/json" \
    --header "Content-Type: application/json" \
    --header "Authorization: Bearer ${{ include.presenter.pat }}" \
    --data '
{{ include.presenter.data | json_prettify | escape_env_variables: include.presenter.numeric_env_names | indent: 4 }}
    '
```
