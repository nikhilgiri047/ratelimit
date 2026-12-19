# Prior Art and Gap Analysis: RateLimit

RateLimit sits next to established tools in this space. This page describes what common
alternatives cover and where RateLimit adds value.

## Capability comparison

| Capability | RateLimit | Typical alternative |
| --- | :---: | :---: |
| Simulates four algorithms side by side | Yes | One library each |
| Fairness and burst metrics | Yes | No |
| Runs offline with zero dependencies | Yes | Needs Redis or gateway |

## The gap this project closes

API rate limiting protects services from abuse and keeps resource use fair. RateLimit lets you simulate four classic algorithms offline, compare queueing behavior, measure Jain fairness across clients, and detect bursts before you deploy the policy.

## What is intentionally out of scope

- No hosted service, user accounts, or cloud sync.
- No telemetry: all analysis runs locally on your machine.
- Input formats and languages are limited to those listed in the README.

## Status

This gap analysis is reviewed with each release. Comments and corrections are welcome in
[Discussions](https://github.com/nikhilgiri047/ratelimit/discussions).
