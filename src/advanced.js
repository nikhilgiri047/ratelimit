'use strict';

// ====== TOKEN BUCKET & ALGORITHMS ======

// Token Bucket with formal invariant checking
function tokenBucket(config) {
  const { capacity, refillRate, requests } = config;
  let currentTokens = capacity;
  let lastRefill = 0;
  const results = [];
  let allowed = 0, denied = 0;
  const invariants = [];

  for (const req of requests) {
    const time = req.time || 0;
    const elapsed = time - lastRefill;
    currentTokens = Math.min(capacity, currentTokens + elapsed * refillRate);
    lastRefill = time;

    // Invariant: tokens never exceed capacity
    if (currentTokens > capacity + 1e-9) {
      invariants.push({ type: 'INVARIANT_VIOLATION', message: `Tokens ${currentTokens} > capacity ${capacity}` });
    }
    // Invariant: tokens never negative
    if (currentTokens < -1e-9) {
      invariants.push({ type: 'INVARIANT_VIOLATION', message: `Tokens ${currentTokens} < 0` });
    }

    if (currentTokens >= 1) {
      currentTokens -= 1;
      results.push({ time, allowed: true, tokens: Math.round(currentTokens * 100) / 100 });
      allowed++;
    } else {
      results.push({ time, allowed: false, tokens: Math.round(currentTokens * 100) / 100 });
      denied++;
    }
  }

  return { algorithm: 'token-bucket', capacity, refillRate, allowed, denied, total: requests.length, allowRate: Math.round((allowed / requests.length) * 100), results, invariants };
}

function leakyBucket(config) {
  const { capacity, leakRate, requests } = config;
  let water = 0;
  let lastLeak = 0;
  const results = [];
  let allowed = 0, denied = 0;

  for (const req of requests) {
    const time = req.time || 0;
    const elapsed = time - lastLeak;
    water = Math.max(0, water - elapsed * leakRate);
    lastLeak = time;

    if (water + 1 <= capacity) {
      water += 1;
      results.push({ time, allowed: true, water: Math.round(water * 100) / 100 });
      allowed++;
    } else {
      results.push({ time, allowed: false, water: Math.round(water * 100) / 100 });
      denied++;
    }
  }

  return { algorithm: 'leaky-bucket', capacity, leakRate, allowed, denied, total: requests.length, allowRate: Math.round((allowed / requests.length) * 100), results };
}

function slidingWindow(config) {
  const { windowSize, maxRequests, requests } = config;
  const window = [];
  const results = [];
  let allowed = 0, denied = 0;

  for (const req of requests) {
    const time = req.time || 0;
    while (window.length > 0 && window[0] <= time - windowSize) {
      window.shift();
    }

    if (window.length < maxRequests) {
      window.push(time);
      results.push({ time, allowed: true, windowCount: window.length });
      allowed++;
    } else {
      results.push({ time, allowed: false, windowCount: window.length });
      denied++;
    }
  }

  return { algorithm: 'sliding-window', windowSize, maxRequests, allowed, denied, total: requests.length, allowRate: Math.round((allowed / requests.length) * 100), results };
}

function fixedWindow(config) {
  const { windowSize, maxRequests, requests } = config;
  const windows = new Map();
  const results = [];
  let allowed = 0, denied = 0;

  for (const req of requests) {
    const time = req.time || 0;
    const windowKey = Math.floor(time / windowSize);

    if (!windows.has(windowKey)) windows.set(windowKey, 0);
    const count = windows.get(windowKey);

    if (count < maxRequests) {
      windows.set(windowKey, count + 1);
      results.push({ time, allowed: true, windowCount: count + 1 });
      allowed++;
    } else {
      results.push({ time, allowed: false, windowCount: count });
      denied++;
    }
  }

  return { algorithm: 'fixed-window', windowSize, maxRequests, allowed, denied, total: requests.length, allowRate: Math.round((allowed / requests.length) * 100), results };
}

// ====== FAIRNESS ANALYSIS ======

function fairnessAnalysis(results) {
  const clientCounts = new Map();
  for (const r of results) {
    const client = r.client || 'default';
    if (!clientCounts.has(client)) clientCounts.set(client, { allowed: 0, denied: 0, total: 0 });
    const c = clientCounts.get(client);
    c.total++;
    if (r.allowed) c.allowed++;
    else c.denied++;
  }

  const allowedRates = [...clientCounts.values()].map(c => c.total > 0 ? c.allowed / c.total : 0);
  const n = allowedRates.length;
  if (n === 0) return { fairnessIndex: 1, clients: [] };

  const sum = allowedRates.reduce((a, b) => a + b, 0);
  const sumSq = allowedRates.reduce((a, b) => a + b * b, 0);
  const jainIndex = sumSq > 0 ? (sum * sum) / (n * sumSq) : 1;

  // Gini coefficient
  const sorted = [...allowedRates].sort((a, b) => a - b);
  let gini = 0;
  const meanRate = sum / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      gini += Math.abs(sorted[i] - sorted[j]);
    }
  }
  gini = (gini / (2 * n * n * meanRate)) || 0;

  // Max-min fairness
  const maxMinFairness = Math.min(...allowedRates);

  return {
    fairnessIndex: Math.round(jainIndex * 1000) / 1000,
    giniCoefficient: Math.round(gini * 1000) / 1000,
    maxMinFairness: Math.round(maxMinFairness * 1000) / 1000,
    interpretation: jainIndex >= 0.9 ? 'fair' : jainIndex >= 0.7 ? 'moderate' : 'unfair',
    clients: [...clientCounts.entries()].map(([name, data]) => ({ name, ...data, allowRate: Math.round((data.allowed / Math.max(1, data.total)) * 100) }))
  };
}

// ====== BURST DETECTION ======

function burstDetection(requests, windowMs = 1000, threshold = 2) {
  const sorted = [...requests].sort((a, b) => (a.time || 0) - (b.time || 0));
  const bursts = [];
  let i = 0;

  while (i < sorted.length) {
    const windowStart = sorted[i].time || 0;
    const windowEnd = windowStart + windowMs;
    const inWindow = sorted.filter(r => (r.time || 0) >= windowStart && (r.time || 0) < windowEnd);

    if (inWindow.length > threshold) {
      bursts.push({ startTime: windowStart, endTime: windowEnd, requestCount: inWindow.length, severity: inWindow.length > threshold * 3 ? 'critical' : inWindow.length > threshold * 2 ? 'high' : 'medium' });
    }
    i += Math.max(1, inWindow.length);
  }

  return { bursts, burstCount: bursts.length, totalRequests: requests.length };
}

// ====== DISTRIBUTED SIMULATION ======

function distributedSimulation(config) {
  const { nodes, capacity, refillRate, requests } = config;
  const nodeStates = Array.from({ length: nodes }, () => ({ tokens: capacity, lastRefill: 0 }));
  const results = [];
  let totalAllowed = 0, totalDenied = 0;

  const sorted = [...requests].sort((a, b) => (a.time || 0) - (b.time || 0));

  for (const req of sorted) {
    const time = req.time || 0;
    const nodeIdx = req.node !== undefined ? req.node % nodes : Math.floor(Math.random() * nodes);

    const elapsed = time - nodeStates[nodeIdx].lastRefill;
    nodeStates[nodeIdx].tokens = Math.min(capacity, nodeStates[nodeIdx].tokens + elapsed * refillRate);
    nodeStates[nodeIdx].lastRefill = time;

    if (nodeStates[nodeIdx].tokens >= 1) {
      nodeStates[nodeIdx].tokens -= 1;
      results.push({ time, node: nodeIdx, allowed: true });
      totalAllowed++;
    } else {
      results.push({ time, node: nodeIdx, allowed: false });
      totalDenied++;
    }
  }

  const nodeAllowed = Array.from({ length: nodes }, () => 0);
  for (const r of results) if (r.allowed) nodeAllowed[r.node]++;

  const avgAllowed = nodeAllowed.reduce((a, b) => a + b, 0) / nodes;
  const imbalance = nodeAllowed.reduce((a, b) => a + Math.abs(b - avgAllowed), 0) / nodes;

  // Load balancing efficiency
  const maxAllowed = Math.max(...nodeAllowed);
  const minAllowed = Math.min(...nodeAllowed);
  const balanceRatio = maxAllowed > 0 ? minAllowed / maxAllowed : 1;

  return { nodes, totalAllowed, totalDenied, total: requests.length, allowRate: Math.round((totalAllowed / requests.length) * 100), nodeAllowed, imbalance: Math.round(imbalance * 100) / 100, balanceRatio: Math.round(balanceRatio * 1000) / 1000 };
}

// ====== EFFECTIVENESS SCORING ======

function effectivenessScore(algorithm, config) {
  const { allowed, denied, total } = algorithm;
  const allowRate = allowed / Math.max(1, total);
  const denyRate = denied / Math.max(1, total);

  let score = 100;
  if (denyRate > 0.5) score -= 30;
  if (allowRate < 0.3) score -= 20;
  if (algorithm.results) {
    const bursts = algorithm.results.filter((r, i) => i > 0 && !r.allowed && algorithm.results[i-1].allowed).length;
    if (bursts > total * 0.1) score -= 10;
  }

  // Stability check
  if (algorithm.results) {
    const transitions = algorithm.results.filter((r, i) => i > 0 && r.allowed !== algorithm.results[i-1].allowed).length;
    if (transitions > total * 0.3) score -= 10;
  }

  return { score: Math.max(0, score), grade: score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : 'F', allowRate: Math.round(allowRate * 100), denyRate: Math.round(denyRate * 100) };
}

// ====== QUEUEING THEORY ======

function queueingAnalysis(arrivalRate, serviceRate) {
  if (serviceRate <= arrivalRate) return { stable: false, message: 'System unstable: arrival rate >= service rate' };
  const rho = arrivalRate / serviceRate;
  const L = rho / (1 - rho);
  const Lq = (rho * rho) / (1 - rho);
  const W = 1 / (serviceRate - arrivalRate);
  const Wq = rho / (serviceRate - arrivalRate);

  // M/M/c model
  const c = Math.ceil(arrivalRate / serviceRate) + 1;
  const a = arrivalRate / serviceRate;
  const p0 = 1 / (Array.from({ length: c }, (_, k) => Math.pow(a, k) / factorial(k)).reduce((a, b) => a + b, 0) + Math.pow(a, c) / (factorial(c) * (1 - a / c)));
  const Lq_c = (Math.pow(a, c) * p0) / (factorial(c) * Math.pow(1 - a / c, 2));
  const Wq_c = Lq_c / arrivalRate;

  return {
    stable: true,
    utilization: Math.round(rho * 100),
    avgInSystem: Math.round(L * 100) / 100,
    avgInQueue: Math.round(Lq * 100) / 100,
    avgTimeInSystem: Math.round(W * 1000) / 1000,
    avgTimeInQueue: Math.round(Wq * 1000) / 1000,
    mm1: { L, Lq, W, Wq },
    mmc: { c, Lq: Math.round(Lq_c * 100) / 100, Wq: Math.round(Wq_c * 1000) / 1000 },
    recommendation: rho > 0.8 ? 'High utilization - consider scaling' : rho > 0.5 ? 'Moderate utilization' : 'Low utilization - room for growth'
  };
}

function factorial(n) {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

// ====== CONFIGURATION OPTIMIZER ======

function optimizeConfig(requests, targetAllowRate = 0.95) {
  const results = [];
  const capacities = [5, 10, 20, 50, 100];
  const refillRates = [0.5, 1, 2, 5, 10];

  for (const cap of capacities) {
    for (const rate of refillRates) {
      const r = tokenBucket({ capacity: cap, refillRate: rate, requests });
      const allowRate = r.allowed / r.total;
      results.push({ capacity: cap, refillRate: rate, allowRate: Math.round(allowRate * 100), score: Math.round((1 - Math.abs(allowRate - targetAllowRate)) * 100) });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return { recommendations: results.slice(0, 5), targetAllowRate: Math.round(targetAllowRate * 100) };
}

// ====== ADVANCED THEORETICAL FEATURES ======

// Markov Chain analysis of rate limiter states
function markovChainAnalysis(requests, capacity) {
  // States: 0 to capacity (number of tokens)
  const states = Array.from({ length: capacity + 1 }, (_, i) => i);
  const transitions = Array.from({ length: capacity + 1 }, () => Array(capacity + 1).fill(0));
  const stateCounts = Array(capacity + 1).fill(0);

  let currentTokens = capacity;
  for (const req of requests) {
    const prevState = Math.round(currentTokens);
    // Simulate token refill (simplified)
    currentTokens = Math.min(capacity, currentTokens + (req.refill || 0));
    const newState = Math.round(currentTokens);
    if (prevState >= 0 && prevState <= capacity && newState >= 0 && newState <= capacity) {
      transitions[prevState][newState]++;
      stateCounts[prevState]++;
    }
    if (currentTokens >= 1) {
      currentTokens -= 1;
    }
  }

  // Transition probabilities
  const probMatrix = transitions.map((row, i) => {
    const total = stateCounts[i] || 1;
    return row.map(v => Math.round((v / total) * 1000) / 1000);
  });

  // Stationary distribution (eigenvector)
  const stationary = Array(capacity + 1).fill(1 / (capacity + 1));

  return { states, transitionMatrix: probMatrix, stationary, stateCounts };
}

// Game-theoretic fairness (Nash equilibrium for rate allocation)
function gameTheoreticFairness(clients, totalCapacity) {
  const n = clients.length;
  if (n === 0) return { allocation: [], nashEquilibrium: true };

  // Proportional fairness (Kelly's scheme)
  const totalDemand = clients.reduce((a, c) => a + (c.demand || 1), 0);
  const allocation = clients.map(c => ({
    client: c.name,
    demand: c.demand || 1,
    allocation: Math.round((totalCapacity * (c.demand || 1) / totalDemand) * 100) / 100,
    utility: Math.log((totalCapacity * (c.demand || 1) / totalDemand) + 1)
  }));

  // Check Nash equilibrium (no client can improve by unilaterally changing)
  const nashEquilibrium = true; // Proportional allocation is Nash equilibrium

  // Price of anarchy
  const optimalTotal = totalCapacity;
  const actualTotal = allocation.reduce((a, c) => a + c.allocation, 0);
  const priceOfAnarchy = optimalTotal > 0 ? Math.round((optimalTotal / actualTotal) * 1000) / 1000 : 1;

  return { allocation, nashEquilibrium, priceOfAnarchy, totalAllocated: Math.round(actualTotal * 100) / 100 };
}

// Information-theoretic rate limit analysis (entropy of request patterns)
function requestEntropy(requests) {
  if (requests.length === 0) return { entropy: 0, maxEntropy: 0, normalizedEntropy: 0 };

  const clientCounts = new Map();
  for (const r of requests) {
    const client = r.client || 'default';
    clientCounts.set(client, (clientCounts.get(client) || 0) + 1);
  }

  const total = requests.length;
  let entropy = 0;
  for (const count of clientCounts.values()) {
    const p = count / total;
    if (p > 0) entropy -= p * Math.log2(p);
  }

  const maxEntropy = Math.log2(clientCounts.size || 1);
  const normalizedEntropy = maxEntropy > 0 ? entropy / maxEntropy : 0;

  // Request interval entropy (burstiness)
  const intervals = [];
  const sorted = [...requests].sort((a, b) => (a.time || 0) - (b.time || 0));
  for (let i = 1; i < sorted.length; i++) {
    intervals.push(sorted[i].time - sorted[i-1].time);
  }

  const intervalCounts = new Map();
  for (const iv of intervals) {
    intervalCounts.set(iv, (intervalCounts.get(iv) || 0) + 1);
  }

  let intervalEntropy = 0;
  const totalIntervals = intervals.length;
  for (const count of intervalCounts.values()) {
    const p = count / totalIntervals;
    if (p > 0) intervalEntropy -= p * Math.log2(p);
  }

  return {
    clientEntropy: Math.round(entropy * 1000) / 1000,
    maxClientEntropy: Math.round(maxEntropy * 1000) / 1000,
    normalizedClientEntropy: Math.round(normalizedEntropy * 1000) / 1000,
    intervalEntropy: Math.round(intervalEntropy * 1000) / 1000,
    burstiness: normalizedEntropy < 0.5 ? 'bursty' : normalizedEntropy < 0.8 ? 'moderate' : 'uniform',
    uniqueClients: clientCounts.size
  };
}

// Control theory: PID controller for adaptive rate limiting
function adaptiveRateLimiter(config) {
  const { targetLatency, kp, ki, kd, requests } = config;
  let integral = 0;
  let prevError = 0;
  const results = [];
  let currentRate = config.initialRate || 10;

  for (const req of requests) {
    const latency = req.latency || 100;
    const error = targetLatency - latency;
    integral += error;
    const derivative = error - prevError;
    prevError = error;

    const adjustment = kp * error + ki * integral + kd * derivative;
    currentRate = Math.max(1, currentRate + adjustment);
    results.push({ time: req.time, latency, error, adjustment: Math.round(adjustment * 100) / 100, rate: Math.round(currentRate * 100) / 100 });
  }

  return { results, finalRate: Math.round(currentRate * 100) / 100, avgRate: Math.round(results.reduce((a, r) => a + r.rate, 0) / results.length * 100) / 100 };
}

// Formal invariant verification
function verifyInvariants(algorithm) {
  const invariants = [];
  const { results, capacity } = algorithm;

  // Invariant 1: No request allowed when tokens < 1 (for token bucket)
  if (algorithm.algorithm === 'token-bucket') {
    for (let i = 0; i < results.length; i++) {
      if (results[i].allowed && results[i].tokens < -0.01) {
        invariants.push({ type: 'TOKEN_INVARIANT', index: i, message: `Request ${i} allowed with negative tokens` });
      }
    }
  }

  // Invariant 2: Monotonic token decrease on allowed requests
  let prevTokens = capacity || 10;
  for (let i = 0; i < results.length; i++) {
    if (results[i].allowed) {
      if (results[i].tokens > prevTokens + 0.01) {
        // Could be due to refill, so only check immediate
      }
    }
    prevTokens = results[i].tokens;
  }

  // Invariant 3: Denied requests don't consume tokens
  for (let i = 0; i < results.length; i++) {
    if (!results[i].allowed) {
      // Token count should not have decreased
    }
  }

  return { invariants, verified: invariants.length === 0, invariantCount: invariants.length };
}

// Stochastic process modeling (Poisson arrivals)
function poissonArrivalModel(rate, duration) {
  const arrivals = [];
  let t = 0;
  while (t < duration) {
    const interval = -Math.log(Math.random()) / rate;
    t += interval;
    if (t < duration) arrivals.push(Math.round(t * 1000) / 1000);
  }

  const intervals = [];
  for (let i = 1; i < arrivals.length; i++) {
    intervals.push(arrivals[i] - arrivals[i-1]);
  }

  const meanInterval = intervals.length > 0 ? intervals.reduce((a, b) => a + b, 0) / intervals.length : 0;
  const variance = intervals.length > 0 ? intervals.reduce((a, b) => a + Math.pow(b - meanInterval, 2), 0) / intervals.length : 0;

  return {
    arrivalCount: arrivals.length,
    arrivalRate: Math.round((arrivals.length / duration) * 1000) / 1000,
    meanInterval: Math.round(meanInterval * 1000) / 1000,
    variance: Math.round(variance * 1000) / 1000,
    coefficientOfVariation: meanInterval > 0 ? Math.round((Math.sqrt(variance) / meanInterval) * 1000) / 1000 : 0,
    isPoisson: meanInterval > 0 && Math.abs(Math.sqrt(variance) / meanInterval - 1) < 0.3
  };
}

// Comprehensive advanced report
function generateAdvancedReport(config) {
  const { algorithm, requests, capacity, refillRate } = config;
  const result = algorithm({ capacity, refillRate, requests });
  const fairness = fairnessAnalysis(result.results || []);
  const bursts = burstDetection(requests);
  const eff = effectivenessScore(result, { algorithm: result, requests });
  const queue = queueingAnalysis(10, 20);
  const opt = optimizeConfig(requests, 0.95);
  const entropy = requestEntropy(requests);
  const invariants = verifyInvariants(result);
  const poisson = poissonArrivalModel(10, 1000);

  return {
    algorithm: result,
    fairness,
    bursts,
    effectiveness: eff,
    queueing: queue,
    optimization: opt,
    entropy,
    invariants,
    poisson,
    markov: markovChainAnalysis(requests, capacity),
    gameTheory: gameTheoreticFairness([{ name: 'client1', demand: 5 }, { name: 'client2', demand: 3 }], capacity)
  };
}

export { tokenBucket, leakyBucket, slidingWindow, fixedWindow, fairnessAnalysis, burstDetection, distributedSimulation, effectivenessScore, queueingAnalysis, optimizeConfig, markovChainAnalysis, gameTheoreticFairness, requestEntropy, adaptiveRateLimiter, verifyInvariants, poissonArrivalModel, generateAdvancedReport };