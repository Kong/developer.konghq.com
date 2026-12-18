export type ProductExpectation = {
  path: string;
  webPage: Record<string, unknown>;
  software: Record<string, unknown>;
};

export const PRODUCTS: ProductExpectation[] = [
  {
    "path": "/gateway/",
    "webPage": {
      "@type": "WebPage",
      "@id": "https://developer.konghq.com/gateway/#webpage",
      "url": "https://developer.konghq.com/gateway/",
      "name": "Kong Gateway",
      "isPartOf": {
        "@id": "https://developer.konghq.com/#website"
      },
      "publisher": {
        "@id": "https://konghq.com/#organization"
      },
      "about": {
        "@id": "https://konghq.com/products/kong-gateway#software"
      }
    },
    "software": {
      "@type": "SoftwareApplication",
      "@id": "https://konghq.com/products/kong-gateway#software",
      "name": "Kong Gateway",
      "description": "The world’s most adopted open source API gateway. Lightweight and built on NGINX, with plugins for security, authentication, transformation, and analytics, and deployment on-prem, in any cloud, on Kubernetes, or serverless.",
      "applicationCategory": "DeveloperApplication",
      "applicationSubCategory": "API Gateway",
      "operatingSystem": "Linux, Docker, Kubernetes",
      "url": "https://konghq.com/products/kong-gateway",
      "downloadUrl": "https://developer.konghq.com/gateway/install/",
      "softwareHelp": {
        "@type": "CreativeWork",
        "url": "https://developer.konghq.com/gateway/"
      },
      "license": "https://www.apache.org/licenses/LICENSE-2.0",
      "codeRepository": "https://github.com/kong/kong",
      "isAccessibleForFree": true,
      "featureList": [
        "50K+ transactions per second per node",
        "Runs on-prem, in any cloud, on Kubernetes, or serverless",
        "Database-backed, DB-less, hybrid, and cloud-hosted modes",
        "Configuration via Admin API, Kong Manager, or declarative config for CI/CD",
        "Plugins for security, authentication, transformation, and analytics",
        "Custom plugins with the Plugin Development Kit",
        "Kubernetes-native configuration with Kong Ingress Controller",
        "Protocol support for REST, gRPC, GraphQL, WebSockets, UDP, SOAP, and Kafka",
        "Enterprise: RBAC, OpenID Connect, OPA authorization, secrets manager integrations, FIPS 140-2 compliant data planes"
      ],
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
        "description": "Free open source edition. Kong Enterprise and Kong Konnect editions add enterprise features."
      },
      "publisher": {
        "@id": "https://konghq.com/#organization"
      }
    }
  },
  {
    "path": "/konnect/",
    "webPage": {
      "@type": "WebPage",
      "@id": "https://developer.konghq.com/konnect/#webpage",
      "url": "https://developer.konghq.com/konnect/",
      "name": "Kong Konnect",
      "isPartOf": {
        "@id": "https://developer.konghq.com/#website"
      },
      "publisher": {
        "@id": "https://konghq.com/#organization"
      },
      "about": {
        "@id": "https://konghq.com/products/kong-konnect#software"
      }
    },
    "software": {
      "@type": "SoftwareApplication",
      "@id": "https://konghq.com/products/kong-konnect#software",
      "name": "Kong Konnect",
      "description": "Kong Konnect unifies API, AI, and event connectivity so teams can govern, observe, and scale APIs, agents, MCP servers, AI traffic, and event streams.",
      "applicationCategory": "DeveloperApplication",
      "applicationSubCategory": "AI Connectivity Platform",
      "operatingSystem": "Web browser (SaaS)",
      "url": "https://konghq.com/products/kong-konnect",
      "softwareHelp": {
        "@type": "CreativeWork",
        "url": "https://developer.konghq.com/konnect/"
      },
      "audience": {
        "@type": "Audience",
        "audienceType": "Platform engineering, API, AI, and event streaming teams"
      },
      "featureList": [
        "Gateway Manager",
        "Dedicated Cloud Gateways",
        "Mesh Manager",
        "Developer Portal",
        "MCP Registry",
        "Service Catalog",
        "Advanced Analytics",
        "API Observability with Active Tracing",
        "Metering & Billing",
        "Context Mesh",
        "Hybrid and Kong-managed deployment",
        "Automation via Admin API, decK, Kong Operator, and Terraform"
      ],
      "publisher": {
        "@id": "https://konghq.com/#organization"
      }
    }
  },
  {
    "path": "/ai-gateway/",
    "webPage": {
      "@type": "WebPage",
      "@id": "https://developer.konghq.com/ai-gateway/#webpage",
      "url": "https://developer.konghq.com/ai-gateway/",
      "name": "Kong AI Gateway",
      "isPartOf": {
        "@id": "https://developer.konghq.com/#website"
      },
      "publisher": {
        "@id": "https://konghq.com/#organization"
      },
      "about": {
        "@id": "https://konghq.com/products/kong-ai-gateway#software"
      }
    },
    "software": {
      "@type": "SoftwareApplication",
      "@id": "https://konghq.com/products/kong-ai-gateway#software",
      "name": "Kong AI Gateway",
      "description": "Govern LLM, MCP, and agent-to-agent (A2A) traffic with one gateway: access control, PII sanitization, semantic caching and routing, token quotas, and L7 observability across AI providers.",
      "applicationCategory": "DeveloperApplication",
      "applicationSubCategory": "AI Gateway",
      "url": "https://konghq.com/products/kong-ai-gateway",
      "softwareHelp": {
        "@type": "CreativeWork",
        "url": "https://developer.konghq.com/ai-gateway/"
      },
      "featureList": [
        "Unified API across multiple LLM providers, with provider switching for availability",
        "Semantic caching, routing, and load balancing for LLM traffic",
        "PII sanitization, semantic prompt guards, and access control",
        "Automatic MCP tool and server generation from Kong-managed APIs",
        "MCP server authentication and context optimization",
        "Agent-to-agent (A2A) authentication, authorization, telemetry, and auditing",
        "User, model, and time-bound quotas for LLM consumption and token spend",
        "Showback and chargeback for LLM, agent, and MCP usage",
        "L7 observability for token spend, tool usage, logging, and tracing"
      ],
      "publisher": {
        "@id": "https://konghq.com/#organization"
      }
    }
  },
  {
    "path": "/insomnia/",
    "webPage": {
      "@type": "WebPage",
      "@id": "https://developer.konghq.com/insomnia/#webpage",
      "url": "https://developer.konghq.com/insomnia/",
      "name": "Kong Insomnia",
      "isPartOf": {
        "@id": "https://developer.konghq.com/#website"
      },
      "publisher": {
        "@id": "https://konghq.com/#organization"
      },
      "about": {
        "@id": "https://konghq.com/products/kong-insomnia#software"
      }
    },
    "software": {
      "@type": "SoftwareApplication",
      "@id": "https://konghq.com/products/kong-insomnia#software",
      "name": "Kong Insomnia",
      "description": "Kong Insomnia is an open source API client and design platform that simplifies debugging, testing, and building APIs - including REST, GraphQL, and gRPC.",
      "url": "https://konghq.com/products/kong-insomnia",
      "applicationCategory": "DeveloperApplication",
      "operatingSystem": "Windows, macOS, Linux",
      "downloadUrl": "https://insomnia.rest/download",
      "publisher": {
        "@id": "https://konghq.com/#organization"
      },
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD",
        "availability": "https://schema.org/InStock"
      },
      "screenshot": "https://konghq.com/wp-content/uploads/2023/04/insomnia-hero-ui.png",
      "license": "https://github.com/Kong/insomnia/blob/develop/LICENSE.txt",
      "featureList": [
        "Automated API testing with environment variables and workflows",
        "Support for REST, GraphQL, and gRPC requests",
        "OpenAPI design and Git sync",
        "Lightweight, fast, and open source",
        "Integration with Kong Gateway and Konnect"
      ]
    }
  }
];
