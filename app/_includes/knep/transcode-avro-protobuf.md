## Converting between Avro and Protobuf

{{site.event_gateway_short}} can convert a record between Avro and Protobuf {% new_in 1.4 %}, as long as you give it a pair of compatible schemas.
The source schema comes from the parent Schema Validation policy. The target schema comes from `schema_source`.

For Protobuf output, `schema_source` is required and must set `message_name` to the name of the message that {{site.event_gateway_short}} converts each record into.
Use `message_name` with both `inline` and `reference` schema sources.

If the schemas aren't compatible, the conversion fails and the `failure_mode` of the policy applies.

### Schema compatibility

Two schemas are compatible when all of the following are true:

* Every matched pair of fields has an equivalent type. See [Type equivalence](#type-equivalence).
* Matched Protobuf enums list their symbols with the values `0`, `1`, `2`, and so on, in order, and no two symbols share a value. Avro enum symbols have no value, only a position that starts at `0`.
* Matched Protobuf `oneof` fields don't have two members of the same type, because an Avro union can't have two branches of the same type. Every `oneof` member must have a matching Avro union branch, and every union branch must match exactly one member.
* Matched Protobuf fields don't use the well-known types `Any`, `Struct`, `Value`, `ListValue`, `NullValue`, `Duration`, or `UInt64Value`. None of these have a standard Avro representation.
* The Avro schema doesn't use logical types other than `timestamp-millis`, `timestamp-micros`, and `timestamp-nanos`.

### Fields with no counterpart

The Protobuf message and the Avro record don't need the same set of fields.
Use `on_unknown_field` to choose what happens to a field in the source record that has no counterpart in the target schema:

<!--vale off-->
{% table %}
columns:
  - title: Value
    key: value
  - title: Description
    key: description
rows:
  - value: "`fail`"
    description: The conversion fails and the `failure_mode` of the policy applies. This is the default.
  - value: "`drop`"
    description: "{{site.event_gateway_short}} leaves the field out of the converted record."
{% endtable %}
<!--vale on-->

An enum value with no counterpart in the target schema always fails the conversion.

### Field names

When converting from Protobuf to Avro, the `json_name` option of a Protobuf field sets the name of the Avro field.
When converting from Avro to Protobuf, {{site.event_gateway_short}} converts the Avro field name from camelCase to snake_case.

### Type equivalence

The following table lists the equivalent Avro and Protobuf types:

<!--vale off-->
{% table %}
columns:
  - title: Avro type
    key: avro
  - title: Protobuf type
    key: protobuf
  - title: Notes
    key: notes
rows:
  - avro: "`boolean`"
    protobuf: "`bool`"
    notes: ""
  - avro: "`int`"
    protobuf: "`int32`, `sint32`, `sfixed32`"
    notes: "From Avro to Protobuf, `int` can also map to the other integer types."
  - avro: "`long`"
    protobuf: "`int64`, `sint64`, `sfixed64`, `uint32`, `fixed32`"
    notes: "From Avro to Protobuf, `long` can also map to `uint64` and `fixed64`, because Avro can't represent unsigned 64-bit integers."
  - avro: "`float`"
    protobuf: "`float`"
    notes: ""
  - avro: "`double`"
    protobuf: "`double`"
    notes: ""
  - avro: "`string`"
    protobuf: "`string`"
    notes: ""
  - avro: "`bytes`"
    protobuf: "`bytes`"
    notes: ""
  - avro: "`enum`"
    protobuf: "`enum`"
    notes: "Symbols match by name. Avro position `n` maps to the Protobuf symbol with value `n`."
  - avro: "`record`"
    protobuf: "`message`"
    notes: ""
  - avro: "`array<T>`"
    protobuf: "`repeated T`"
    notes: ""
  - avro: "`map<V>`"
    protobuf: "`map<string, V>`"
    notes: "Avro maps only support string keys. From Protobuf to Avro, {{site.event_gateway_short}} converts map keys to strings."
  - avro: "`union`"
    protobuf: "`optional` field or `oneof` member"
    notes: See [Optional fields and unions](#optional-fields-and-unions).
  - avro: "`timestamp-millis`, `timestamp-micros`"
    protobuf: "`google.protobuf.Timestamp`"
    notes: "From Protobuf to Avro, the result is `timestamp-micros`, and precision beyond microseconds is truncated. From Avro to Protobuf, no precision is lost."
{% endtable %}
<!--vale on-->

### Optional fields and unions

When converting from Protobuf to Avro, a field becomes a nullable Avro union (`["null", T]`) if the field has presence.
These Protobuf fields have presence:
* Singular message fields.
* Singular scalar or enum fields marked `optional`.
* Members of a `oneof`.

A `oneof` becomes an Avro union.

When converting from Avro to Protobuf, a union of `null` and one other type (`["null", T]`) becomes a singular field marked `optional`.
Any other union, including a union that doesn't start with `null`, becomes a `oneof`.
