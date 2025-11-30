import { Worker, Job } from 'bullmq';
import { RegistrarJobData, QUEUE_NAMES, connection } from '../lib/queue';
import abvClient from '../lib/abvClient';
import prisma from '../lib/prisma';
import { Orchestrator } from '../lib/orchestrator';

const orchestrator = new Orchestrator();

/**
 * Registrar Worker - Registers IP assets to Story Protocol
 * Uses abv.dev's built-in Story integration for seamless registration
 */
export const registrarWorker = new Worker<RegistrarJobData>(
  QUEUE_NAMES.REGISTRAR,
  async (job: Job<RegistrarJobData>) => {
    const { jobId, userId, assetId, contentUrl, ipfsCid, metadata, royaltyConfig } = job.data;

    try {
      console.log(`[Registrar Worker] Processing job ${jobId}`);

      // Update job status to REGISTERING
      await orchestrator.updateJobStatus(jobId, 'REGISTERING');
      await job.updateProgress(10);

      // Step 1: Register to Story Protocol via abv.dev
      console.log(`[Registrar Worker] Registering to Story Protocol via abv.dev`);
      
      const storyResult = await abvClient.registerToStory({
        contentUrl: `ipfs://${ipfsCid}`,
        metadata: {
          name: metadata.name,
          description: metadata.description,
          category: metadata.category,
          tags: metadata.tags,
        },
        royalty: royaltyConfig,
      });

      await job.updateProgress(60);

      // Step 2: Update asset with Story Protocol details
      console.log(`[Registrar Worker] Updating asset ${assetId}`);
      
      await prisma.asset.update({
        where: { id: assetId },
        data: {
          storyAssetId: storyResult.assetId,
          metadataJson: {
            ...(metadata as any),
            storyTxHash: storyResult.txHash,
            registeredAt: new Date().toISOString(),
          },
        },
      });

      await job.updateProgress(80);

      // Step 3: Create royalty record if configured
      if (royaltyConfig) {
        console.log(`[Registrar Worker] Creating royalty record`);
        
        await prisma.royalty.create({
          data: {
            assetId,
            configJson: royaltyConfig,
          },
        });
      }

      await job.updateProgress(90);

      // Step 4: Update job status
      await orchestrator.updateJobStatus(jobId, 'COMPLETED', {
        storyAssetId: storyResult.assetId,
        metadata: {
          storyTxHash: storyResult.txHash,
          ipfsCid,
          registeredAt: new Date().toISOString(),
        },
      });

      await job.updateProgress(100);

      console.log(`[Registrar Worker] Job ${jobId} completed successfully`);
      console.log(`  - Story Asset ID: ${storyResult.assetId}`);
      console.log(`  - Transaction Hash: ${storyResult.txHash}`);
      console.log(`  - IPFS CID: ${ipfsCid}`);

      // Send notification
      await orchestrator.sendNotification({
        jobId,
        userId,
        type: 'webhook',
        recipient: userId,
        message: 'IP asset registration completed',
        data: {
          storyAssetId: storyResult.assetId,
          txHash: storyResult.txHash,
          ipfsCid,
          contentUrl,
        },
      });

      return {
        success: true,
        storyAssetId: storyResult.assetId,
        txHash: storyResult.txHash,
      };
    } catch (error) {
      console.error(`[Registrar Worker] Job ${jobId} failed:`, error);

      await orchestrator.updateJobStatus(jobId, 'FAILED', {
        errorMessage: error instanceof Error ? error.message : 'Unknown error',
      });

      throw error;
    }
  },
  {
    connection,
    concurrency: parseInt(process.env.WORKER_CONCURRENCY || '3'),
  }
);

// Worker event handlers
registrarWorker.on('completed', (job) => {
  console.log(`[Registrar Worker] Job ${job.id} completed`);
});

registrarWorker.on('failed', (job, err) => {
  console.error(`[Registrar Worker] Job ${job?.id} failed:`, err);
});

registrarWorker.on('error', (err) => {
  console.error('[Registrar Worker] Worker error:', err);
});

export default registrarWorker;
