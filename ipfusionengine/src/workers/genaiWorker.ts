import { Worker, Job } from 'bullmq';
import { GenAIJobData, QUEUE_NAMES, connection } from '../lib/queue';
import abvClient from '../lib/abvClient';
import { uploadToSupabase } from '../lib/supabase';
import { downloadAndPinToIPFS } from '../lib/pinata';
import { Orchestrator } from '../lib/orchestrator';
import prisma from '../lib/prisma';
import axios from 'axios';

const orchestrator = new Orchestrator();

/**
 * GenAI Worker - Processes AI generation jobs using abv.dev
 */
export const genAIWorker = new Worker<GenAIJobData>(
  QUEUE_NAMES.GENAI,
  async (job: Job<GenAIJobData>) => {
    const { jobId, userId, mode, prompt, inputUrl, options } = job.data;

    try {
      console.log(`[GenAI Worker] Processing job ${jobId}`);

      // Update job status to PROCESSING
      await orchestrator.updateJobStatus(jobId, 'PROCESSING');
      await job.updateProgress(10);

      // Step 1: Call abv.dev to generate content
      console.log(`[GenAI Worker] Calling abv.dev for generation`);
      const generateResult = await abvClient.generate({
        mode,
        prompt,
        options: {
          ...options,
        },
        storyProtocol: {
          autoRegister: true, // Use abv.dev's built-in Story integration
          metadata: {
            name: options?.name || `Generated ${mode} - ${Date.now()}`,
            description: options?.description || `Generated via RWA-IPFusion Engine using prompt: ${prompt.substring(0, 100)}`,
            category: options?.category || 'AI Generated',
            tags: options?.tags || ['ai-generated', mode],
          },
          royalty: options?.royalty,
        },
      });

      await orchestrator.updateJobStatus(jobId, 'PROCESSING', {
        abvJobId: generateResult.jobId,
      });
      await job.updateProgress(30);

      // Step 2: Poll abv.dev until generation is complete
      console.log(`[GenAI Worker] Polling abv.dev job ${generateResult.jobId}`);
      const completedJob = await abvClient.pollJobUntilComplete(
        generateResult.jobId,
        60, // max 60 attempts
        5000 // 5 second interval
      );

      if (!completedJob.outputUrl) {
        throw new Error('No output URL from abv.dev');
      }

      await job.updateProgress(60);

      // Step 3: Upload to Supabase Storage
      console.log(`[GenAI Worker] Uploading to Supabase`);
      await orchestrator.updateJobStatus(jobId, 'UPLOADING');

      const response = await axios.get(completedJob.outputUrl, {
        responseType: 'arraybuffer',
      });
      const fileBuffer = Buffer.from(response.data);
      const fileExtension = mode === 'text2text' ? 'txt' : mode === 'text2video' ? 'mp4' : 'png';
      const fileName = `generated-${jobId}.${fileExtension}`;

      const supabaseResult = await uploadToSupabase(
        fileBuffer,
        fileName,
        response.headers['content-type'] || 'application/octet-stream'
      );

      await job.updateProgress(70);

      // Step 4: Pin to IPFS via Pinata
      console.log(`[GenAI Worker] Pinning to IPFS`);
      const ipfsResult = await downloadAndPinToIPFS(
        supabaseResult.url,
        fileName
      );

      await job.updateProgress(85);

      // Step 5: Update database with results
      console.log(`[GenAI Worker] Updating database`);
      
      // Create asset record
      const asset = await prisma.asset.create({
        data: {
          jobId,
          supabaseUrl: supabaseResult.url,
          ipfsCid: ipfsResult.IpfsHash,
          storyAssetId: completedJob.storyAssetId,
          metadataJson: completedJob.metadata || {},
          fileType: fileExtension,
          fileSize: BigInt(fileBuffer.length),
        },
      });

      await orchestrator.updateJobStatus(jobId, 'COMPLETED', {
        outputUrl: supabaseResult.url,
        storyAssetId: completedJob.storyAssetId,
        metadata: {
          ipfsCid: ipfsResult.IpfsHash,
          ipfsUrl: ipfsResult.ipfsUrl,
          gatewayUrl: ipfsResult.gatewayUrl,
          abvMetadata: completedJob.metadata,
          storyTxHash: completedJob.storyTxHash,
        },
      });

      await job.updateProgress(100);

      console.log(`[GenAI Worker] Job ${jobId} completed successfully`);
      console.log(`  - Output URL: ${supabaseResult.url}`);
      console.log(`  - IPFS CID: ${ipfsResult.IpfsHash}`);
      console.log(`  - Story Asset ID: ${completedJob.storyAssetId}`);

      // Send notification
      await orchestrator.sendNotification({
        jobId,
        userId,
        type: 'webhook',
        recipient: userId,
        message: 'Generation job completed',
        data: {
          outputUrl: supabaseResult.url,
          ipfsCid: ipfsResult.IpfsHash,
          storyAssetId: completedJob.storyAssetId,
        },
      });

      return {
        success: true,
        outputUrl: supabaseResult.url,
        ipfsCid: ipfsResult.IpfsHash,
        storyAssetId: completedJob.storyAssetId,
      };
    } catch (error) {
      console.error(`[GenAI Worker] Job ${jobId} failed:`, error);

      await orchestrator.updateJobStatus(jobId, 'FAILED', {
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  },
  {
    connection,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5'),
  }
);

// Worker event handlers
genAIWorker.on('completed', (job) => {
  console.log(`[GenAI Worker] Job ${job.id} completed`);
});

genAIWorker.on('failed', (job, err) => {
  console.error(`[GenAI Worker] Job ${job?.id} failed:`, err);
});

genAIWorker.on('error', (err) => {
  console.error('[GenAI Worker] Worker error:', err);
});

export default genAIWorker;
