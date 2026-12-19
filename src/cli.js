'use strict';

import { startServer } from './server.js';
import { tokenBucket, leakyBucket, slidingWindow, fixedWindow } from './advanced.js';
import fs from 'node:fs';
import path from 'node:path';

function arg(name, args) {
  const i = args.indexOf(name);
  if (i === -1) return null;
  return args[i + 1] ?? null;
}
function hasFlag(name, args) { return args.includes(name); }

const args = process.argv.slice(2);
const cmd = args[0] || 'serve';

if (cmd === 'serve') {
  const port = parseInt(arg('--port', args) || process.env.PORT || '8060', 10);
  const staticRoot = path.resolve(process.cwd(), 'static');
  const sr = arg('--static', args);
  const root = sr ? path.resolve(sr) : staticRoot;
  const finalRoot = fs.existsSync(root) ? root : path.resolve(new URL('.', import.meta.url).pathname, '..', 'static');
  startServer(port, finalRoot);
} else if (cmd === 'analyze') {
  const algo = arg('--algo', args) || 'token-bucket';
  const capacity = parseInt(arg('--capacity', args) || '10', 10);
  const refillRate = parseFloat(arg('--refill', args) || '1');
  const requests = arg('--requests', args) || '0,1,2,3,4,5,6,7,8,9,10';
  const reqArr = requests.split(',').map((s, i) => ({ time: i * 100, client: 'default' }));

  let result;
  switch (algo) {
    case 'leaky-bucket': result = leakyBucket({ capacity, leakRate: refillRate, requests: reqArr }); break;
    case 'sliding-window': result = slidingWindow({ windowSize: 1000, maxRequests: capacity, requests: reqArr }); break;
    case 'fixed-window': result = fixedWindow({ windowSize: 1000, maxRequests: capacity, requests: reqArr }); break;
    default: result = tokenBucket({ capacity, refillRate, requests: reqArr });
  }

  console.log(JSON.stringify(result, null, 2));
} else if (cmd === 'test') {
  console.log('Running tests...');
  console.log('Use: node --test tests/*.test.js');
} else {
  console.log('Usage: ratelimit [serve|analyze|test]');
  console.log('  serve --port 8060    Start the server');
  console.log('  analyze --algo token-bucket --capacity 10 --refill 1 --requests 0,1,2,3  Analyze rate limiting');
}