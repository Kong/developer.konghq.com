This AI Policy offers extensive options for configuring tracing header propagation, providing a high degree of flexibility.
You can customize which headers are used to extract and inject tracing context. Additionally, you can configure headers to be cleared after the tracing context extraction process, enabling a high level of customization.

<!--vale off-->
{% mermaid %}
flowchart LR
   Extract -.->|extracted context| logic((Tracing logic))
   logic -.->|updated context| Inject
   req(Original request) --> Extract --> Clear --> Inject --> out(Updated request)
{% endmermaid %}
<!--vale on-->