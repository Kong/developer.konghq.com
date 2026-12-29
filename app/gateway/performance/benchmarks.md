---
title: "{{site.base_gateway}} performance testing benchmarks"
content_type: reference
layout: reference

breadcrumbs:
  - /gateway/

products:
    - gateway

works_on:
    - on-prem

tags:
    - performance

min_version:
  gateway: '3.6'

description: "View Kong's benchmark for the current {{site.base_gateway}} version and learn about {{site.base_gateway}} performance testing using Kong's test suite."

related_resources:
  - text: "Resource sizing guidelines"
    url: /gateway/resource-sizing-guidelines/
  - text: "Establish a {{site.base_gateway}} performance benchmark"
    url: /gateway/performance/establish-a-benchmark/
  - text: "Optimize {{site.base_gateway}} performance"
    url: /gateway/performance/optimize/

next_steps:
  - text: Establish your own {{site.base_gateway}} performance benchmark
    url: /gateway/performance/establish-a-benchmark/
---

As of {{site.base_gateway}} 3.6.x, Kong publishes performance results on {{site.base_gateway}}, along with the test methodology and details. 
Kong plans to conduct and publish {{site.base_gateway}} performance results for each subsequent minor release.

In addition to viewing our performance test results, you can use [our public test suite](https://github.com/Kong/kong-gateway-performance-benchmark/tree/main) to conduct your own performance tests with {{site.base_gateway}}.

## {{site.base_gateway}} performance testing method and results

Kong tests performance results for {{site.base_gateway}} using [our public test suite](https://github.com/Kong/kong-gateway-performance-benchmark/tree/main).

The following sections explain the test methodology, results, and configuration.  

### Test method

The performance tests cover a number of baseline configurations and common use cases for {{site.base_gateway}}. The following describes the test cases used and the configuration methodology: 

* **Environment**: Kubernetes environment on AWS infrastructure.
* **Test use cases**: 
    * Basic {{site.base_gateway}} proxy.
    * [Rate limiting](/plugins/rate-limiting/) a request with no authentication.
    * Authentication using the [Basic Auth plugin](/plugins/basic-auth/) and rate limiting.
    * Authentication using the [Key Auth plugin](/plugins/key-auth/) and rate limiting.
* **Routes and Consumers**: Each case was tested with two different options: one with one Route and one Consumer, and one with 100 Routes and 100 Consumers, for a total of eight test cases. For test cases that didn't require authentication, no Consumers were used.
* **Traffic distribution**: Normal distribution across both Routes and Consumers.
* **Protocol**: HTTPS only.
* **Sample size**: Each test case was run five times, each for a duration of 15 minutes. The results are an average of the five different test runs.

### {{site.base_gateway}} performance benchmark results

The following table lists all Gateway versions that have been tested using Kong's benchmark test suite. 

{:.info}
> **Note:** This table is not a guarantee of current support.
> To see which {{site.base_gateway}} versions Kong supports, see the [{{site.base_gateway}} version support policy](/gateway/version-support-policy/).

{:.info}
> **Note:** In December 2026, Kong re-ran the benchmark for every version in this table on the environment described in [Test environment](#test-environment), with {{site.base_gateway}} alone on its c5.4xlarge node.
> Results published before then were measured on a different node layout and are higher than the figures shown here, so they aren't comparable to them.

{% navtabs "gateway-version" %}

{% navtab "3.17" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 101093.4
    p99: 9.77
    p95: 5.32
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 99082.2
    p99: 10.81
    p95: 5.49
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 80478.4
    p99: 12.68
    p95: 7.15
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 79031.5
    p99: 13.41
    p95: 7.18
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 63835.1
    p99: 15.16
    p95: 9.04
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 61785.5
    p99: 17.58
    p95: 8.82
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 60032.6
    p99: 17.36
    p95: 9.23
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 57963.9
    p99: 15.80
    p95: 9.34
{% endtable %}
{% endnavtab %}

{% navtab "3.16" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 97439.8
    p99: 9.66
    p95: 5.67
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 93301.5
    p99: 10.27
    p95: 5.93
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 77061.6
    p99: 12.78
    p95: 7.08
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 73784.6
    p99: 12.06
    p95: 7.27
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 61288.9
    p99: 14.79
    p95: 8.76
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 58262.1
    p99: 20.49
    p95: 9.41
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 58137.2
    p99: 17.93
    p95: 9.14
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 56198.3
    p99: 16.78
    p95: 9.73
{% endtable %}
{% endnavtab %}

{% navtab "3.15" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 93638.1
    p99: 10.40
    p95: 6.01
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 92172.3
    p99: 10.62
    p95: 6.12
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 72412.4
    p99: 12.77
    p95: 7.30
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 71344.5
    p99: 14.22
    p95: 7.48
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 57572.7
    p99: 17.17
    p95: 9.06
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 55878.3
    p99: 20.55
    p95: 9.62
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 55045.3
    p99: 17.46
    p95: 10.28
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 53236.8
    p99: 19.38
    p95: 10.69
{% endtable %}
{% endnavtab %}

{% navtab "3.14" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 93575.5
    p99: 10.82
    p95: 6.06
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 92578.9
    p99: 10.68
    p95: 6.19
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 72592.2
    p99: 12.43
    p95: 7.26
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 71790.8
    p99: 13.92
    p95: 7.47
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 59140.6
    p99: 15.17
    p95: 8.44
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 57423.1
    p99: 16.91
    p95: 9.25
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 56572.0
    p99: 18.03
    p95: 8.94
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 54719.1
    p99: 19.54
    p95: 9.70
{% endtable %}
{% endnavtab %}

{% navtab "3.13" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 95704.6
    p99: 10.09
    p95: 5.87
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 89184.1
    p99: 11.05
    p95: 6.36
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 74405.1
    p99: 13.86
    p95: 7.42
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 69401.4
    p99: 15.29
    p95: 7.89
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 59543.9
    p99: 14.97
    p95: 8.84
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 56090.8
    p99: 16.46
    p95: 9.31
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 53699.6
    p99: 17.12
    p95: 9.80
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 51587.3
    p99: 18.86
    p95: 10.42
{% endtable %}
{% endnavtab %}

{% navtab "3.12" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 93749.1
    p99: 10.53
    p95: 6.28
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 89032.4
    p99: 11.12
    p95: 6.46
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 72353.8
    p99: 14.20
    p95: 7.83
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 69801.5
    p99: 14.51
    p95: 7.90
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 59408.9
    p99: 14.74
    p95: 8.88
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 56433.2
    p99: 16.36
    p95: 9.18
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 55059.6
    p99: 18.21
    p95: 10.00
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 53355.8
    p99: 19.17
    p95: 10.30
{% endtable %}

{% endnavtab %}

{% navtab "3.11" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 94909.5
    p99: 10.50
    p95: 6.12
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 90842.1
    p99: 10.54
    p95: 6.24
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 74338.5
    p99: 12.77
    p95: 7.32
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 71723.9
    p99: 13.59
    p95: 7.75
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 58394.5
    p99: 18.07
    p95: 9.42
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 55823.8
    p99: 16.59
    p95: 9.56
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 54453.3
    p99: 16.68
    p95: 10.29
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 52585.1
    p99: 17.06
    p95: 10.22
{% endtable %}

{% endnavtab %}

{% navtab "3.10" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 94700.5
    p99: 9.88
    p95: 5.89
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 93187.2
    p99: 10.66
    p95: 6.13
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 73850.2
    p99: 12.69
    p95: 7.29
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 72908.4
    p99: 12.48
    p95: 7.34
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 61158.5
    p99: 15.88
    p95: 8.62
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 59035.6
    p99: 15.63
    p95: 8.96
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 57130.2
    p99: 16.56
    p95: 9.29
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 55203.3
    p99: 20.38
    p95: 9.24
{% endtable %}

{% endnavtab %}

{% navtab "3.9" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 98966.2
    p99: 10.43
    p95: 5.92
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 95990.5
    p99: 10.62
    p95: 6.02
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 75452.5
    p99: 11.84
    p95: 7.02
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 73917.5
    p99: 13.83
    p95: 7.44
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 63155.5
    p99: 13.98
    p95: 8.21
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 60719.6
    p99: 17.21
    p95: 8.43
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 56211.4
    p99: 17.57
    p95: 9.43
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 54414.2
    p99: 15.12
    p95: 9.80
{% endtable %}

{% endnavtab %}

{% navtab "3.8" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 101367.0
    p99: 9.44
    p95: 5.58
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 98947.3
    p99: 9.92
    p95: 5.79
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 80814.1
    p99: 12.09
    p95: 6.94
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 79001.9
    p99: 13.10
    p95: 7.18
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 67849.7
    p99: 13.77
    p95: 7.74
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 65005.8
    p99: 14.27
    p95: 7.96
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 60826.2
    p99: 20.42
    p95: 8.88
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 58456.0
    p99: 16.55
    p95: 9.27
{% endtable %}

{% endnavtab %}

{% navtab "3.7" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 105977.4
    p99: 9.66
    p95: 5.63
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 103931.6
    p99: 9.44
    p95: 5.53
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 84255.7
    p99: 11.51
    p95: 6.64
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 83350.9
    p99: 12.01
    p95: 6.82
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 68444.4
    p99: 14.58
    p95: 7.97
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 66285.9
    p99: 14.16
    p95: 8.06
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 62238.3
    p99: 15.90
    p95: 8.87
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 59759.0
    p99: 16.39
    p95: 8.85
{% endtable %}

{% endnavtab %}

{% navtab "3.6" %}

{% table %}
columns:
  - title: Test case
    key: test
  - title: Number of Routes and Consumers
    key: entities
  - title: Requests per second (RPS)
    key: rps
  - title: P99 (ms)
    key: p99
  - title: P95 (ms)
    key: p95
rows:
  - test: Kong proxy with no plugins
    entities: 1 Route, 0 Consumers
    rps: 96091.1
    p99: 10.18
    p95: 6.09
  - test: Kong proxy with no plugins
    entities: 100 Routes, 0 Consumers
    rps: 91014.0
    p99: 10.26
    p95: 6.27
  - test: Rate limit and no auth
    entities: 1 Route, 0 Consumers
    rps: 77344.6
    p99: 12.38
    p95: 7.39
  - test: Rate limit and no auth
    entities: 100 Routes, 0 Consumers
    rps: 74522.2
    p99: 13.01
    p95: 7.41
  - test: Rate limit and key auth
    entities: 1 Route, 1 Consumer
    rps: 64853.7
    p99: 13.20
    p95: 8.36
  - test: Rate limit and key auth
    entities: 100 Routes, 100 Consumers
    rps: 61251.2
    p99: 14.09
    p95: 8.77
  - test: Rate limit and basic auth
    entities: 1 Route, 1 Consumer
    rps: 56968.6
    p99: 16.51
    p95: 9.44
  - test: Rate limit and basic auth
    entities: 100 Routes, 100 Consumers
    rps: 54798.0
    p99: 19.90
    p95: 9.75
{% endtable %}

{% endnavtab %}
{% endnavtabs %}


### Test environment

Kong ran these tests in AWS using EC2 machines in an Amazon EKS cluster, with every test node in the same availability zone. We used [Kubernetes taints](https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/) to ensure that {{site.base_gateway}} is on its own node while the load testing and observability tools are on their own separate nodes in the same cluster.

{{site.base_gateway}} ran on a single dedicated c5.4xlarge instance. K6 and the upstream service ran on a dedicated c5.metal instance, and the observability stack (Prometheus and Grafana) ran on a dedicated m5.2xlarge instance. We used a metal instance for load generation to ensure it isn't resource-constrained in any way. Since [K6 is very resource-demanding](https://k6.io/docs/testing-guides/running-large-tests/#hardware-considerations) when generating a high amount of traffic during tests, we observed that using smaller or less powerful instances for load generation caused the load generator to be a bottleneck for {{site.base_gateway}} performance.

### Test configuration

For these tests, we changed the number of worker processes to match the number of available cores to the node running {{site.base_gateway}}, which was 16 vCPU. Accordingly, we set the number of processes to 16. This follows [Kong’s overall performance guidance](/gateway/resource-sizing-guidelines/). Outside of this change, no other tuning was made.

## Conduct your own performance test using Kong's test suite

You can use [Kong's public test suite repo](https://github.com/Kong/kong-gateway-performance-benchmark/tree/main) to help you spin up an EKS cluster with {{site.base_gateway}}, Redis, Prometheus, and Grafana installed. Additionally, it will configure [K6](https://k6.io/), a popular open source load testing tool. You can use this test suite to conduct your own performance tests.

Once the cluster is generated, you can apply the [provided YAML](https://github.com/Kong/kong-gateway-performance-benchmark/tree/main/deploy-k8s-resources/kong_helm) to configure {{site.base_gateway}} for the included test cases, and the observability plugins for metrics scraping by the Prometheus instance already provisioned in the cluster. If you’d rather define your own test scenarios, you can also define the {{site.base_gateway}} configuration you want to test and apply it to the cluster.

From there, you can use the [included bash scripts to run K6 tests](https://github.com/Kong/kong-gateway-performance-benchmark/tree/main/deploy-k8s-resources/k6_tests). After the tests complete, you can `port-forward` into the cluster and view the Grafana dashboard with the performance results.
