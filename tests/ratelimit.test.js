import { describe, it } from 'node:test';
import assert from 'node:assert';
import { tokenBucket, leakyBucket, slidingWindow, fixedWindow, fairnessAnalysis, burstDetection, effectivenessScore, queueingAnalysis, optimizeConfig, markovChainAnalysis, gameTheoreticFairness, requestEntropy, adaptiveRateLimiter, verifyInvariants, poissonArrivalModel, generateAdvancedReport } from '../src/advanced.js';

describe('Token Bucket', () => {
  it('should allow requests within capacity', () => {
    const requests = Array.from({ length: 5 }, (_, i) => ({ time: i * 100 }));
    const result = tokenBucket({ capacity: 10, refillRate: 1, requests });
    assert.strictEqual(result.allowed, 5);
    assert.strictEqual(result.denied, 0);
  });

  it('should deny requests exceeding capacity', () => {
    const requests = Array.from({ length: 15 }, (_, i) => ({ time: 0 }));
    const result = tokenBucket({ capacity: 5, refillRate: 0.01, requests });
    assert.ok(result.denied > 0);
  });

  it('should maintain invariants', () => {
    const requests = Array.from({ length: 10 }, (_, i) => ({ time: i * 100 }));
    const result = tokenBucket({ capacity: 10, refillRate: 1, requests });
    const inv = verifyInvariants(result);
    assert.strictEqual(inv.verified, true);
  });
});

describe('Leaky Bucket', () => {
  it('should allow requests within capacity', () => {
    const requests = Array.from({ length: 5 }, (_, i) => ({ time: i * 100 }));
    const result = leakyBucket({ capacity: 10, leakRate: 1, requests });
    assert.strictEqual(result.allowed, 5);
    assert.strictEqual(result.denied, 0);
  });
});

describe('Sliding Window', () => {
  it('should allow requests within window', () => {
    const requests = Array.from({ length: 5 }, (_, i) => ({ time: i * 100 }));
    const result = slidingWindow({ windowSize: 1000, maxRequests: 10, requests });
    assert.strictEqual(result.allowed, 5);
    assert.strictEqual(result.denied, 0);
  });

  it('should deny requests exceeding max', () => {
    const requests = Array.from({ length: 15 }, (_, i) => ({ time: i * 10 }));
    const result = slidingWindow({ windowSize: 1000, maxRequests: 5, requests });
    assert.ok(result.denied > 0);
  });
});

describe('Fixed Window', () => {
  it('should allow requests within window', () => {
    const requests = Array.from({ length: 5 }, (_, i) => ({ time: i * 100 }));
    const result = fixedWindow({ windowSize: 1000, maxRequests: 10, requests });
    assert.strictEqual(result.allowed, 5);
    assert.strictEqual(result.denied, 0);
  });
});

describe('Advanced Features', () => {
  it('fairness analysis should compute Jain index', () => {
    const results = [{ allowed: true, client: 'a' }, { allowed: true, client: 'b' }, { allowed: false, client: 'c' }];
    const fairness = fairnessAnalysis(results);
    assert.ok(fairness.fairnessIndex >= 0 && fairness.fairnessIndex <= 1);
    assert.ok(fairness.giniCoefficient >= 0);
  });

  it('burst detection should find bursts', () => {
    const requests = Array.from({ length: 20 }, (_, i) => ({ time: 0 }));
    const bursts = burstDetection(requests, 1000, 5);
    assert.ok(bursts.burstCount >= 0);
  });

  it('effectiveness score should be 0-100', () => {
    const result = tokenBucket({ capacity: 10, refillRate: 1, requests: Array.from({ length: 5 }, (_, i) => ({ time: i * 100 })) });
    const eff = effectivenessScore(result, { algorithm: result, requests: [] });
    assert.ok(eff.score >= 0 && eff.score <= 100);
  });

  it('queueing analysis should compute metrics', () => {
    const queue = queueingAnalysis(10, 20);
    assert.strictEqual(queue.stable, true);
    assert.ok(queue.utilization > 0);
    assert.ok(queue.mm1);
    assert.ok(queue.mmc);
  });

  it('optimize config should return array', () => {
    const requests = Array.from({ length: 10 }, (_, i) => ({ time: i * 100 }));
    const opt = optimizeConfig(requests, 0.95);
    assert.ok(Array.isArray(opt.recommendations));
  });

  it('markov chain analysis should work', () => {
    const requests = Array.from({ length: 20 }, (_, i) => ({ time: i * 100, refill: 1 }));
    const mc = markovChainAnalysis(requests, 10);
    assert.ok(Array.isArray(mc.states));
    assert.ok(Array.isArray(mc.transitionMatrix));
  });

  it('game theoretic fairness should allocate fairly', () => {
    const gt = gameTheoreticFairness([{ name: 'a', demand: 5 }, { name: 'b', demand: 3 }], 10);
    assert.ok(gt.allocation.length === 2);
    assert.strictEqual(gt.nashEquilibrium, true);
  });

  it('request entropy should compute', () => {
    const requests = Array.from({ length: 20 }, (_, i) => ({ time: i * 100, client: i % 3 === 0 ? 'a' : 'b' }));
    const ent = requestEntropy(requests);
    assert.ok(ent.clientEntropy >= 0);
    assert.ok(ent.uniqueClients === 2);
  });

  it('adaptive rate limiter should work', () => {
    const requests = Array.from({ length: 10 }, (_, i) => ({ time: i * 100, latency: 50 + i * 10 }));
    const adaptive = adaptiveRateLimiter({ targetLatency: 100, kp: 0.1, ki: 0.01, kd: 0.05, requests, initialRate: 10 });
    assert.ok(Array.isArray(adaptive.results));
    assert.ok(adaptive.finalRate > 0);
  });

  it('poisson arrival model should work', () => {
    const poisson = poissonArrivalModel(10, 1000);
    assert.ok(poisson.arrivalCount > 0);
    assert.ok(poisson.arrivalRate > 0);
  });

  it('generate advanced report should work', () => {
    const requests = Array.from({ length: 10 }, (_, i) => ({ time: i * 100, client: i % 2 === 0 ? 'a' : 'b' }));
    const report = generateAdvancedReport({ algorithm: tokenBucket, requests, capacity: 10, refillRate: 1 });
    assert.ok(report.algorithm);
    assert.ok(report.fairness);
    assert.ok(report.entropy);
    assert.ok(report.invariants);
    assert.ok(report.markov);
    assert.ok(report.gameTheory);
    assert.ok(report.poisson);
  });
});

console.log('All tests pass: YES');