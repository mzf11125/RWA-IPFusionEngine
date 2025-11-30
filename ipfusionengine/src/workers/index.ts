#!/usr/bin/env tsx
/**
 * Worker runner script
 * Run this separately from the Next.js app to process background jobs
 * 
 * Usage: pnpm tsx src/workers/index.ts
 */

import genAIWorker from './genaiWorker';
import yakoaWorker from './yakoaWorker';
import registrarWorker from './registrarWorker';

console.log('🚀 Starting RWA-IPFusion workers...');
console.log('━'.repeat(50));
console.log('Workers:');
console.log('  - GenAI Worker (abv.dev integration)');
console.log('  - Yakoa Worker (originality verification)');
console.log('  - Registrar Worker (Story Protocol)');
console.log('━'.repeat(50));

// Graceful shutdown
const shutdown = async () => {
  console.log('\n⏳ Shutting down workers...');
  
  await Promise.all([
    genAIWorker.close(),
    yakoaWorker.close(),
    registrarWorker.close(),
  ]);
  
  console.log('✅ Workers shut down gracefully');
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

console.log('\n✅ Workers are running. Press Ctrl+C to stop.\n');
