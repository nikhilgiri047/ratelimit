<div align="center">
  <img src="docs/banner.svg" alt="RateLimit banner" width="100%" />
</div>

<p align="center">
  <a href="https://github.com/nikhilgiri047/ratelimit/actions/workflows/ci.yml"><img src="https://github.com/nikhilgiri047/ratelimit/actions/workflows/ci.yml/badge.svg" alt="CI status" /></a>
  <a href="https://github.com/nikhilgiri047/ratelimit/releases"><img src="https://img.shields.io/github/v/release/nikhilgiri047/ratelimit?color=7c3aed&label=release" alt="Latest release" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e.svg" alt="MIT license" /></a>
  <img src="https://img.shields.io/badge/runtime-Node.js%2018%2B-339933?logo=node.js&logoColor=white" alt="Node.js 18+" />
  <a href="https://github.com/nikhilgiri047/ratelimit/stargazers"><img src="https://img.shields.io/github/stars/nikhilgiri047/ratelimit?style=social" alt="GitHub stars" /></a>
</p>

<h3 align="center">Simulate and compare rate limiting algorithms offline — with fairness and burst metrics.</h3>

<p align="center">Offline API rate limiting analyzer: simulate token bucket, leaky bucket, sliding window, and fixed window algorithms with fairness and burst metrics.</p>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> &middot;
  <a href="#key-features"><strong>Features</strong></a> &middot;
  <a href="#how-it-works"><strong>How it works</strong></a> &middot;
  <a href="https://github.com/nikhilgiri047/ratelimit/discussions"><strong>Discussions</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/overview.png" alt="RateLimit dashboard" width="100%" />
</p>

## Why RateLimit?

API rate limiting protects services from abuse and keeps resource use fair. RateLimit lets you simulate four classic algorithms offline, compare queueing behavior, measure Jain fairness across clients, and detect bursts before you deploy the policy.

| | RateLimit | Typical alternative |
| --- | :---: | :---: |
| Simulates four algorithms side by side | Yes | One library each |
| Fairness and burst metrics | Yes | No |
| Runs offline with zero dependencies | Yes | Needs Redis or gateway |

## Who it's for

- Backend engineers choosing a rate limit algorithm
- Platform teams tuning API quotas
- Students learning rate limiting with runnable models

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

```bash
npm install -g ratelimit
ratelimit analyze --algo token-bucket --capacity 10 --refill 1
ratelimit serve --port 8060
```

A per-request allow/deny table with fairness metrics, then a local dashboard.

## Usage

```bash
ratelimit analyze --algo sliding-window --capacity 5 --requests 0,1,2,3
ratelimit serve --port 8060
```

## How it works

The analysis is deterministic and explainable. Core building blocks:

- Jain fairness index
- Queueing behavior of leaky bucket
- Distributed rate-limit imbalance metrics

Every result is computed locally. No cloud calls, no telemetry, no hidden heuristics.

## Documentation

- [PRIOR_ART.md](PRIOR_ART.md) — prior art and where this project adds value
- [SECURITY.md](SECURITY.md) — how to report a vulnerability
- [CONTRIBUTING.md](CONTRIBUTING.md) — development setup and pull request rules
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — community standards

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, run the test suite, and keep changes focused.

## License

MIT &copy; [nikhilgiri047](https://github.com/nikhilgiri047/ratelimit). See [LICENSE](LICENSE).
