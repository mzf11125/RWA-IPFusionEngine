#!/usr/bin/env tsx
/**
 * RWA-IPFusion CLI Tool
 * 
 * Usage:
 *   pnpm cli generate --prompt "..." [options]
 *   pnpm cli verify --url "..." [options]
 *   pnpm cli register --content-url "..." --ipfs-cid "..." [options]
 *   pnpm cli status --job-id "..."
 */

import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

interface CliOptions {
  [key: string]: string | boolean | undefined;
}

function parseArgs(): { command: string; options: CliOptions } {
  const args = process.argv.slice(2);
  const command = args[0];
  const options: CliOptions = {};

  for (let i = 1; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const key = args[i].slice(2);
      const value = args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true;
      options[key] = value;
      if (value !== true) i++;
    }
  }

  return { command, options };
}

async function generate(options: CliOptions) {
  const prompt = options.prompt as string;
  const mode = (options.mode as string) || 'text2image';

  if (!prompt) {
    console.error('❌ Error: --prompt is required');
    process.exit(1);
  }

  console.log('🚀 Generating content...');
  console.log(`   Mode: ${mode}`);
  console.log(`   Prompt: ${prompt}`);

  try {
    const response = await axios.post(`${API_BASE}/api/generate`, {
      mode,
      prompt,
      options: {
        name: options.name,
        description: options.description,
      },
    });

    const { jobId } = response.data;
    console.log(`✓ Job created: ${jobId}`);
    console.log(`\nPoll status with: pnpm cli status --job-id ${jobId}`);

    if (options.wait) {
      await pollJobStatus(jobId);
    }
  } catch (error: any) {
    console.error('❌ Error:', error.response?.data || error.message);
    process.exit(1);
  }
}

async function verify(options: CliOptions) {
  const url = options.url as string;

  if (!url) {
    console.error('❌ Error: --url is required');
    process.exit(1);
  }

  console.log('🔍 Verifying content originality...');
  console.log(`   URL: ${url}`);

  try {
    const response = await axios.post(`${API_BASE}/api/verify`, {
      url,
      metadata: {
        title: options.title,
        creator: options.creator,
      },
    });

    const { jobId } = response.data;
    console.log(`✓ Verification job created: ${jobId}`);
    console.log(`\nPoll status with: pnpm cli status --job-id ${jobId}`);

    if (options.wait) {
      await pollJobStatus(jobId);
    }
  } catch (error: any) {
    console.error('❌ Error:', error.response?.data || error.message);
    process.exit(1);
  }
}

async function register(options: CliOptions) {
  const contentUrl = options['content-url'] as string;
  const ipfsCid = options['ipfs-cid'] as string;
  const name = options.name as string;
  const description = options.description as string;

  if (!contentUrl || !ipfsCid || !name || !description) {
    console.error('❌ Error: --content-url, --ipfs-cid, --name, and --description are required');
    process.exit(1);
  }

  console.log('📝 Registering to Story Protocol...');
  console.log(`   Content URL: ${contentUrl}`);
  console.log(`   IPFS CID: ${ipfsCid}`);

  try {
    const response = await axios.post(`${API_BASE}/api/register`, {
      jobId: options['job-id'],
      contentUrl,
      ipfsCid,
      metadata: {
        name,
        description,
        category: options.category,
        tags: options.tags ? (options.tags as string).split(',') : undefined,
      },
      royaltyConfig: options['royalty-percentage'] ? {
        percentage: parseFloat(options['royalty-percentage'] as string),
        recipient: options['royalty-recipient'] as string,
      } : undefined,
    });

    const { jobId } = response.data;
    console.log(`✓ Registration job created: ${jobId}`);
    console.log(`\nPoll status with: pnpm cli status --job-id ${jobId}`);

    if (options.wait) {
      await pollJobStatus(jobId);
    }
  } catch (error: any) {
    console.error('❌ Error:', error.response?.data || error.message);
    process.exit(1);
  }
}

async function checkStatus(options: CliOptions) {
  const jobId = options['job-id'] as string;

  if (!jobId) {
    console.error('❌ Error: --job-id is required');
    process.exit(1);
  }

  try {
    const response = await axios.get(`${API_BASE}/api/status/${jobId}`);
    const job = response.data;

    console.log('\n📊 Job Status');
    console.log('━'.repeat(50));
    console.log(`Job ID:     ${job.jobId}`);
    console.log(`Type:       ${job.type}`);
    console.log(`Status:     ${job.status}`);
    console.log(`Created:    ${new Date(job.createdAt).toLocaleString()}`);

    if (job.status === 'COMPLETED') {
      console.log('\n✓ Completed Successfully');
      
      if (job.outputUrl) {
        console.log(`Output URL: ${job.outputUrl}`);
      }
      
      if (job.storyAssetId) {
        console.log(`Story Asset ID: ${job.storyAssetId}`);
      }
      
      if (job.originalityScore !== undefined) {
        console.log(`Originality Score: ${job.originalityScore}%`);
        console.log(`Should Register: ${job.shouldRegister ? 'Yes' : 'No'}`);
      }
      
      if (job.assets && job.assets[0]) {
        console.log(`IPFS CID: ${job.assets[0].ipfsCid}`);
      }
    } else if (job.status === 'FAILED') {
      console.log(`\n❌ Failed: ${job.error}`);
    } else {
      console.log(`\n⏳ ${job.status}...`);
    }

    console.log('━'.repeat(50));
  } catch (error: any) {
    console.error('❌ Error:', error.response?.data || error.message);
    process.exit(1);
  }
}

async function pollJobStatus(jobId: string, maxAttempts = 60) {
  console.log('\n⏳ Polling job status...');
  
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise(resolve => setTimeout(resolve, 5000));
    
    try {
      const response = await axios.get(`${API_BASE}/api/status/${jobId}`);
      const job = response.data;

      if (job.status === 'COMPLETED') {
        console.log('\n✓ Job completed!');
        await checkStatus({ 'job-id': jobId });
        return;
      } else if (job.status === 'FAILED') {
        console.log(`\n❌ Job failed: ${job.error}`);
        process.exit(1);
      } else {
        process.stdout.write('.');
      }
    } catch (error) {
      // Continue polling
    }
  }

  console.log('\n⏱️ Polling timeout. Check status manually.');
}

async function main() {
  const { command, options } = parseArgs();

  console.log('🔧 RWA-IPFusion CLI');
  console.log('━'.repeat(50));

  switch (command) {
    case 'generate':
      await generate(options);
      break;
    case 'verify':
      await verify(options);
      break;
    case 'register':
      await register(options);
      break;
    case 'status':
      await checkStatus(options);
      break;
    default:
      console.log('Usage:');
      console.log('  pnpm cli generate --prompt "..." [--mode text2image] [--wait]');
      console.log('  pnpm cli verify --url "..." [--wait]');
      console.log('  pnpm cli register --content-url "..." --ipfs-cid "..." --name "..." --description "..."');
      console.log('  pnpm cli status --job-id "..."');
      console.log('');
      console.log('Options:');
      console.log('  --wait              Wait for job completion');
      console.log('  --name              Name for the asset');
      console.log('  --description       Description for the asset');
      console.log('  --category          Category');
      console.log('  --tags              Comma-separated tags');
      console.log('  --royalty-percentage  Royalty percentage (0-100)');
      console.log('  --royalty-recipient   Royalty recipient address');
      process.exit(1);
  }
}

main().catch(console.error);
