import prisma from './prisma';
import {
  addGenAIJob,
  addYakoaJob,
  addRegistrarJob,
  addNotificationJob,
  GenAIJobData,
  YakoaJobData,
  RegistrarJobData,
} from './queue';
import { JobType, JobStatus } from '@prisma/client';

export interface CreateJobParams {
  userId: string;
  type: JobType;
  mode?: string;
  inputUrl?: string;
  inputPrompt?: string;
  metadata?: Record<string, any>;
}

export interface JobResult {
  jobId: string;
  status: JobStatus;
  message?: string;
}

/**
 * Orchestrator class for coordinating job workflows
 */
export class Orchestrator {
  /**
   * Create a new job in the database
   */
  async createJob(params: CreateJobParams): Promise<JobResult> {
    try {
      const job = await prisma.job.create({
        data: {
          userId: params.userId,
          type: params.type,
          mode: params.mode,
          inputUrl: params.inputUrl,
          inputPrompt: params.inputPrompt,
          metadata: params.metadata || {},
          status: 'PENDING',
        },
      });

      return {
        jobId: job.id,
        status: job.status,
        message: 'Job created successfully',
      };
    } catch (error) {
      console.error('Failed to create job:', error);
      throw new Error(`Failed to create job: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Enqueue a GenAI generation job
   */
  async enqueueGenAIJob(params: {
    userId: string;
    mode: 'text2image' | 'text2text' | 'image2image' | 'text2video';
    prompt: string;
    inputUrl?: string;
    options?: Record<string, any>;
  }): Promise<JobResult> {
    // Create job in database
    const jobResult = await this.createJob({
      userId: params.userId,
      type: 'GENERATE',
      mode: params.mode,
      inputPrompt: params.prompt,
      inputUrl: params.inputUrl,
      metadata: params.options,
    });

    // Enqueue to worker
    const jobData: GenAIJobData = {
      jobId: jobResult.jobId,
      userId: params.userId,
      mode: params.mode,
      prompt: params.prompt,
      inputUrl: params.inputUrl,
      options: params.options,
    };

    await addGenAIJob(jobData);

    return jobResult;
  }

  /**
   * Enqueue a Yakoa verification job
   */
  async enqueueYakoaJob(params: {
    userId: string;
    url: string;
    metadata?: {
      title?: string;
      creator?: string;
    };
  }): Promise<JobResult> {
    // Create job in database
    const jobResult = await this.createJob({
      userId: params.userId,
      type: 'VERIFY',
      inputUrl: params.url,
      metadata: params.metadata,
    });

    // Enqueue to worker
    const jobData: YakoaJobData = {
      jobId: jobResult.jobId,
      userId: params.userId,
      url: params.url,
      metadata: params.metadata,
    };

    await addYakoaJob(jobData);

    return jobResult;
  }

  /**
   * Enqueue a Story Protocol registration job
   */
  async enqueueRegistrarJob(params: {
    userId: string;
    jobId?: string; // Existing job to link
    contentUrl: string;
    ipfsCid: string;
    metadata: {
      name: string;
      description: string;
      category?: string;
      tags?: string[];
    };
    royaltyConfig?: {
      percentage: number;
      recipient: string;
    };
  }): Promise<JobResult> {
    let jobId: string;

    if (params.jobId) {
      // Update existing job
      await prisma.job.update({
        where: { id: params.jobId },
        data: {
          type: 'REGISTER',
          status: 'PENDING',
        },
      });
      jobId = params.jobId;
    } else {
      // Create new job
      const jobResult = await this.createJob({
        userId: params.userId,
        type: 'REGISTER',
        inputUrl: params.contentUrl,
        metadata: params.metadata,
      });
      jobId = jobResult.jobId;
    }

    // Create asset record
    const asset = await prisma.asset.create({
      data: {
        jobId,
        ipfsCid: params.ipfsCid,
        supabaseUrl: params.contentUrl,
        metadataJson: params.metadata,
      },
    });

    // Enqueue to worker
    const jobData: RegistrarJobData = {
      jobId,
      userId: params.userId,
      assetId: asset.id,
      contentUrl: params.contentUrl,
      ipfsCid: params.ipfsCid,
      metadata: params.metadata,
      royaltyConfig: params.royaltyConfig,
    };

    await addRegistrarJob(jobData);

    return {
      jobId,
      status: 'PENDING' as JobStatus,
      message: 'Registration job enqueued',
    };
  }

  /**
   * Update job status
   */
  async updateJobStatus(
    jobId: string,
    status: JobStatus,
    updates?: {
      outputUrl?: string;
      abvJobId?: string;
      yakoaResult?: any;
      storyAssetId?: string;
      errorMessage?: string;
      metadata?: any;
    }
  ): Promise<void> {
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status,
        ...updates,
      },
    });
  }

  /**
   * Get job details
   */
  async getJob(jobId: string) {
    return await prisma.job.findUnique({
      where: { id: jobId },
      include: {
        assets: {
          include: {
            royalties: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            wallet: true,
          },
        },
      },
    });
  }

  /**
   * Get jobs for a user
   */
  async getUserJobs(userId: string, limit: number = 50) {
    return await prisma.job.findMany({
      where: { userId },
      include: {
        assets: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    });
  }

  /**
   * Send notification
   */
  async sendNotification(params: {
    jobId: string;
    userId: string;
    type: 'email' | 'webhook';
    recipient: string;
    message: string;
    data?: Record<string, any>;
  }): Promise<void> {
    await addNotificationJob(params);
  }

  /**
   * Retry failed job
   */
  async retryJob(jobId: string): Promise<JobResult> {
    const job = await prisma.job.findUnique({
      where: { id: jobId },
    });

    if (!job) {
      throw new Error('Job not found');
    }

    if (job.status !== 'FAILED') {
      throw new Error('Only failed jobs can be retried');
    }

    // Reset job status
    await prisma.job.update({
      where: { id: jobId },
      data: {
        status: 'PENDING',
        errorMessage: null,
      },
    });

    // Re-enqueue based on job type
    switch (job.type) {
      case 'GENERATE':
        await addGenAIJob({
          jobId: job.id,
          userId: job.userId,
          mode: job.mode as any,
          prompt: job.inputPrompt || '',
          inputUrl: job.inputUrl || undefined,
          options: job.metadata as any,
        });
        break;

      case 'VERIFY':
        await addYakoaJob({
          jobId: job.id,
          userId: job.userId,
          url: job.inputUrl || '',
          metadata: job.metadata as any,
        });
        break;

      case 'REGISTER':
        // Need to fetch asset details
        const asset = await prisma.asset.findFirst({
          where: { jobId: job.id },
        });

        if (!asset) {
          throw new Error('Asset not found for registration job');
        }

        await addRegistrarJob({
          jobId: job.id,
          userId: job.userId,
          assetId: asset.id,
          contentUrl: asset.supabaseUrl || '',
          ipfsCid: asset.ipfsCid || '',
          metadata: asset.metadataJson as any,
        });
        break;
    }

    return {
      jobId: job.id,
      status: 'PENDING' as JobStatus,
      message: 'Job re-enqueued for retry',
    };
  }
}

export const orchestrator = new Orchestrator();
export default orchestrator;
