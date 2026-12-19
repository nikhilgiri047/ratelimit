'use strict';

import { tokenBucket, leakyBucket, slidingWindow, fixedWindow, fairnessAnalysis, burstDetection, effectivenessScore, queueingAnalysis } from './advanced.js';
import http from 'node:http';

function handleAnalyze(body) {
  const params = new URLSearchParams(body);
  const algo = params.get('algo') || 'token-bucket';
  const capacity = parseInt(params.get('capacity') || '10', 10);
  const refillRate = parseFloat(params.get('refillRate') || '1');
  const reqStr = params.get('requests') || '0,1,2,3,4,5,6,7,8,9,10';
  const requests = reqStr.split(',').map((s, i) => ({ time: i * 100, client: 'default' }));

  let result;
  switch (algo) {
    case 'leaky-bucket': result = leakyBucket({ capacity, leakRate: refillRate, requests }); break;
    case 'sliding-window': result = slidingWindow({ windowSize: 1000, maxRequests: capacity, requests }); break;
    case 'fixed-window': result = fixedWindow({ windowSize: 1000, maxRequests: capacity, requests }); break;
    default: result = tokenBucket({ capacity, refillRate, requests });
  }

  const fairness = fairnessAnalysis(result.results || []);
  const bursts = burstDetection(requests);
  const eff = effectivenessScore(result, { algorithm: result, requests });
  const queue = queueingAnalysis(10, 20);

  let output = `Algorithm: ${result.algorithm}\n`;
  output += `Allowed: ${result.allowed}, Denied: ${result.denied}, Total: ${result.total}\n`;
  output += `Allow Rate: ${result.allowRate}%\n`;
  output += `Fairness Index: ${fairness.fairnessIndex}\n`;
  output += `Bursts Detected: ${bursts.burstCount}\n`;
  output += `Effectiveness Score: ${eff.score}/100 (${eff.grade})\n`;
  output += `\nFairness Details:\n`;
  fairness.clients.forEach(c => output += `  ${c.name}: ${c.allowRate}% allow rate\n`);
  output += `\nBurst Details:\n`;
  bursts.bursts.forEach(b => output += `  ${b.severity}: ${b.requestCount} requests in ${b.startTime}-${b.endTime}\n`);
  output += `\nQueue Analysis:\n`;
  output += `  Utilization: ${queue.utilization}%\n`;
  output += `  Stable: ${queue.stable}\n`;

  return output;
}

function startServer(port, staticRoot) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);

    if (url.pathname === '/' && req.method === 'GET') {
      const html = `<!DOCTYPE html><html><head><title>Rate Limiter</title></head><body>
        <h1>Rate Limiter Demo</h1>
        <form action="/analyze" method="post">
          <label>Algorithm: <select name="algo">
            <option value="token-bucket">Token Bucket</option>
            <option value="leaky-bucket">Leaky Bucket</option>
            <option value="sliding-window">Sliding Window</option>
            <option value="fixed-window">Fixed Window</option>
          </select></label><br>
          <label>Capacity: <input type="number" name="capacity" min="1" value="10"></label><br>
          <label>Refill Rate: <input type="number" name="refillRate" min="0.1" value="1"></label><br>
          <label>Requests (comma-separated): <input type="text" name="requests" value="0,1,2,3,4,5,6,7,8,9,10"></label><br>
          <button type="submit">Analyze</button>
        </form>
        <h2>Results</h2>
        <pre id="output">Enter parameters and submit</pre>
      </body></html>`;
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    } else if (url.pathname === '/analyze' && req.method === 'POST') {
      let body = '';
      req.on('data', chunk => body += chunk);
      req.on('end', () => {
        const output = handleAnalyze(body);
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(`<h1>Rate Limiter Results</h1><pre>${output}</pre><p><a href="/">Back</a></p>`);
      });
    } else {
      res.writeHead(404);
      res.end('Not found');
    }
  });

  server.listen(port, () => console.log(`Rate Limiter running on http://localhost:${port}`));
  return server;
}

export { startServer, handleAnalyze };
export default startServer;