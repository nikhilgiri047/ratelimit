# ratelimit

> **Most rate limiters pick one algorithm. RateLimit lets you compare four.**

Offline API rate limiting analyzer: simulate token bucket, leaky bucket, sliding window, and fixed window algorithms with fairness and burst metrics. Zero dependencies. Runs entirely offline.

**Who it's for:** backend engineers choosing a rate limit algorithm, platform teams tuning API quotas, and students learning rate limiting with runnable models.

<p align="center">
  <a href="https://github.com/nikhilgiri047/ratelimit/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/ratelimit/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/ratelimit/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/ratelimit?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <img src="https://img.shields.io/badge/dependencies-zero-0ea5e9" alt="Zero dependencies" />
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="RateLimit dashboard: algorithm simulation, fairness metrics, and burst detection" width="100%" />
</p>

### The 4 algorithms

Simulate your traffic and receive:

- **Token bucket** — with burst allowance
- **Leaky bucket** — with queue simulation
- **Sliding window** — per-window counting
- **Fixed window** — simple counting

### What you'll get

Analyze your rate limiting and receive:

- **4 algorithms** — token bucket, leaky bucket, sliding window, fixed window
- **Jain fairness index** — across multiple clients
- **Burst detection** — and traffic anomaly reporting
- **Distributed multi-node simulation** — with imbalance metrics
- **Per-request allow/deny table**
- **CLI** for terminals and scripts
- **Local dashboard** with algorithm simulation
- **Zero runtime dependencies**

## Contents

- [Why ratelimit?](#why-ratelimit)
- [Key features](#key-features)
- [Quick start](#quick-start)
- [Example output](#example-output)
- [The 4 algorithms](#the-4-algorithms)
- [How it works](#how-it-works)
- [API](#api)
- [Dashboard](#dashboard)
- [Limitations](#limitations)
- [Documentation](#documentation)
- [FAQ](#faq)
- [Getting help](#getting-help)
- [Contributing](#contributing)
- [License](#license)
- [Roadmap](#roadmap)

## Why ratelimit?

API rate limiting protects services from abuse and keeps resource use fair. RateLimit lets you simulate four classic algorithms offline, compare queueing behavior, measure Jain fairness across clients, and detect bursts before you deploy the policy.

| | RateLimit | Typical alternative |
| --- | :---: | :---: |
| Simulates four algorithms side by side | Yes | One library each |
| Fairness and burst metrics | Yes | No |
| Runs offline with zero dependencies | Yes | Needs Redis or gateway |
| Distributed multi-node simulation | Yes | Manual setup |

## Key features

- Token bucket with burst allowance
- Leaky bucket with queue simulation
- Sliding window per-window counting
- Fixed window simple counting
- Jain fairness index across multiple clients
- Burst detection and traffic anomaly reporting
- Distributed multi-node simulation with imbalance metrics
- CLI and local dashboard; zero runtime dependencies

## Quick start

**Requirements:** Node.js 18+. Zero runtime dependencies.

1. Install globally:

   ```bash
   npm install -g ratelimit
   ```

2. Analyze with token bucket:

   ```bash
   ratelimit analyze --algo token-bucket --capacity 10 --refill 1
   ```

3. Start the dashboard:

   ```bash
   ratelimit serve --port 8060
   ```

   A per-request allow/deny table with fairness metrics, then a local dashboard.

## Example output

```
RateLimit v1.0.0
Algorithm: token-bucket
Capacity: 10, Refill: 1/s
Requests: 20 (15 allowed, 5 denied)

Per-request table:
  Req 1: ALLOW (tokens: 9)
  Req 2: ALLOW (tokens: 8)
  ...
  Req 10: ALLOW (tokens: 0)
  Req 11: DENY (tokens: 0, wait: 1s)
  Req 12: ALLOW (tokens: 1)

Fairness (Jain index):
  Client A: 8/10 allowed (0.8)
  Client B: 7/10 allowed (0.7)
  Overall: 0.95 (fair)

Burst detection:
  Burst at t=2s: 5 requests in 100ms
  Peak rate: 50 req/s (10x average)
```

## The 4 algorithms

**Token bucket** — with burst allowance. Allows bursts up to capacity, then refills at a steady rate. Best for APIs with bursty traffic.

**Leaky bucket** — with queue simulation. Smooths traffic by processing at a constant rate. Best for protecting backends.

**Sliding window** — per-window counting. Counts requests in a sliding time window. Best for accurate limiting.

**Fixed window** — simple counting. Counts requests in fixed time windows. Simplest to implement.

## How it works

The analysis is deterministic and explainable. Core building blocks:

- Jain fairness index
- Queueing behavior of leaky bucket
- Distributed rate-limit imbalance metrics
- Burst detection algorithms

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## API

```js
import { simulate, getFairness, detectBursts, getDistributedMetrics } from 'ratelimit';

const result = simulate({ algo: 'token-bucket', capacity: 10, refill: 1, requests: 20 });
console.log(result.allowed, result.denied, result.fairness);

const fairness = getFairness(result);
console.log(fairness.jainIndex, fairness.perClient);

const bursts = detectBursts(result);
console.log(bursts.count, bursts.peakRate, bursts.timestamps);

const distributed = getDistributedMetrics(result);
console.log(distributed.imbalance, distributed.nodeStats);
```

Advanced helpers are available on the same instance: `getTokenBucket, getLeakyBucket, getSlidingWindow, getFixedWindow`.

## Dashboard

The local dashboard (`ui/dashboard.html`) shows algorithm simulation, fairness metrics, and burst detection. It supports light and dark themes. It runs fully offline: no CDNs, no network calls.

## Limitations

- Input must be request timestamps or traffic patterns.
- Distributed simulation uses simplified node models; real distributed systems may differ.
- Burst detection uses heuristic thresholds; custom thresholds are not supported.
- The dashboard shows sample data; load your own traffic to see real numbers.

## Documentation

- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## FAQ

**Does it run in a browser?** The dashboard is plain HTML/CSS/JS and works offline. The ratelimit engine runs on Node.js.

**Can I use it in CI?** Yes. Call the API functions in a Node script and fail the build on fairness below threshold.

**Does it send data anywhere?** No. All computation runs on your machine.

**Why not just use a Redis-based limiter?** Redis-based limiters need infrastructure. RateLimit simulates offline with zero dependencies.

## Getting help

- Open an [issue](https://github.com/nikhilgiri047/ratelimit/issues) for bugs or feature requests.
- Start a [discussion](https://github.com/nikhilgiri047/ratelimit/discussions) for questions.
- See [SECURITY.md](SECURITY.md) to report a vulnerability privately.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

```bash
npm install
npm test
```

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/ratelimit). See [LICENSE](LICENSE). This project is free to use, modify, and distribute.

## Roadmap

- [ ] GitHub Action for CI rate limit testing
- [ ] More algorithms (adaptive, weighted fair queuing)
- [ ] VS Code extension with inline simulation
- [ ] More traffic patterns (Poisson, bursty)

## Star this repo

If ratelimit helps you choose the right algorithm, please star the repo. It helps others discover the project.

## Star history

<p align="center">
  <a href="https://star-history.com/#nikhilgiri047/ratelimit&Date"><img src="https://api.star-history.com/svg?repos=nikhilgiri047/ratelimit&type=Date" alt="Star history chart" width="600" /></a>
</p>
