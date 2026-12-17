Run [Squid](https://www.squid-cache.org/) in its own Docker container as a simple forward proxy for testing.
Squid publishes port `3128` to the host, so the {{site.ai_gateway}} data plane reaches it through `host.docker.internal`.
Docker Desktop and OrbStack resolve this hostname to the host machine from inside any container.

{:.warning}
> In a production deployment your forward proxy should authenticate {{site.ai_gateway}}, because an open proxy lets any host on the network use it. To do this, set `auth.username` and `auth.password`. You can reference secrets from an [AI Vault](/ai-gateway/entities/ai-vault/#how-do-i-reference-secrets).

1. Create a minimal config file for Squid:

    ```sh
    echo '
    # Allow your local machine. Different container runtimes (Docker Desktop, OrbStack, Colima)
    # allocate bridge networks in different private ranges, so this allows all of them.
    acl localnet src 10.0.0.0/8
    acl localnet src 172.16.0.0/12
    acl localnet src 192.168.0.0/16

    acl SSL_ports port 443
    acl Safe_ports port 80 443

    http_access deny !Safe_ports
    http_access allow localnet
    http_access allow localhost
    http_access deny all

    http_port 3128

    access_log /var/log/squid/access.log combined
    cache_log /var/log/squid/cache.log
    ' > squid.conf
    ```
    {: data-test-prereq="block" }
1. Create a Docker Compose file:

    ```sh
    echo '
    services:
      squid:
        image: ubuntu/squid
        container_name: squid
        ports:
          - "3128:3128"
        volumes:
          - ./squid.conf:/etc/squid/squid.conf:ro
    ' > docker-compose.yml
    ```
    {: data-test-prereq="block" }
1. Start Squid:

    ```sh
    docker compose up -d
    ```
    {: data-test-prereq="block" }
