import { Worker, Job } from 'bullmq';
import { YakoaJobData, QUEUE_NAMES, connection } from '../lib/queue';
import yakoaClient from '../lib/yakoaClient';
import { Orchestrator } from '../lib/orchestrator';
import axios from 'axios';

const orchestrator = new Orchestrator();

/**
 * Yakoa Worker - Processes originality verification jobs
 */
export const yakoaWorker = new Worker<YakoaJobData>(
  QUEUE_NAMES.YAKOA,
  async (job: Job<YakoaJobData>) => {
    const { jobId, userId, url, metadata } = job.data;

    try {
      console.log(`[Yakoa Worker] Processing job ${jobId}`);

      // Update job status to PROCESSING
      await orchestrator.updateJobStatus(jobId, 'PROCESSING');
      await job.updateProgress(10);

      // Step 1: Call Yakoa API to verify originality
      console.log(`[Yakoa Worker] Calling Yakoa for verification`);
      const verifyResult = await yakoaClient.verify({
        url,
        metadata,
      });

      await job.updateProgress(30);

      // Step 2: Poll Yakoa until verification is complete
      console.log(`[Yakoa Worker] Polling Yakoa verification ${verifyResult.verificationId}`);
      const completedVerification = await yakoaClient.pollVerificationUntilComplete(
        verifyResult.verificationId,
        60, // max 60 attempts
        5000 // 5 second interval
      );

      await job.updateProgress(70);

      // Step 3: Calculate recommendation
      const originalityScore = completedVerification.originalityScore || 0;
      const recommendation = yakoaClient.calculateRecommendation(originalityScore);

      await job.updateProgress(85);

      // Step 4: Update database with results
      console.log(`[Yakoa Worker] Updating database`);
      
      const yakoaResult = {
        verificationId: completedVerification.verificationId,
        originalityScore: completedVerification.originalityScore,
        isOriginal: completedVerification.isOriginal,
        matches: completedVerification.matches,
        recommendations: {
          ...recommendation,
          shouldRegister: completedVerification.isOriginal && recommendation.shouldRegister,
        },
        metadata: completedVerification.metadata,
      };

      await orchestrator.updateJobStatus(jobId, 'COMPLETED', {
        yakoaResult,
        metadata: {
          originalityScore,
          shouldRegister: yakoaResult.recommendations.shouldRegister,
          verificationId: completedVerification.verificationId,
        },
      });

      await job.updateProgress(100);

      console.log(`[Yakoa Worker] Job ${jobId} completed successfully`);
      console.log(`  - Originality Score: ${originalityScore}%`);
      console.log(`  - Is Original: ${completedVerification.isOriginal}`);
      console.log(`  - Should Register: ${yakoaResult.recommendations.shouldRegister}`);
      console.log(`  - Matches Found: ${completedVerification.matches?.length || 0}`);

      // Send notification
      await orchestrator.sendNotification({
        jobId,
        userId,
        type: 'webhook',
        recipient: userId,
        message: 'Verification job completed',
        data: {
          originalityScore,
          isOriginal: completedVerification.isOriginal,
          shouldRegister: yakoaResult.recommendations.shouldRegister,
          matchesFound: completedVerification.matches?.length || 0,
        },
      });

      return {
        success: true,
        originalityScore,
        isOriginal: completedVerification.isOriginal,
        shouldRegister: yakoaResult.recommendations.shouldRegister,
        yakoaResult,
      };
    } catch (error) {
      console.error(`[Yakoa Worker] Job ${jobId} failed:`, error);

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
yakoaWorker.on('completed', (job) => {
  console.log(`[Yakoa Worker] Job ${job.id} completed`);
});

yakoaWorker.on('failed', (job, err) => {
  console.error(`[Yakoa Worker] Job ${job?.id} failed:`, err);
});

yakoaWorker.on('error', (err) => {
  console.error('[Yakoa Worker] Worker error:', err);
});

export default yakoaWorker;
