import { Queue, Worker, QueueEvents } from 'bullmq';
import { Redis } from 'ioredis';

// Initialize Redis connection for BullMQ (IORedis format)
// Upstash Redis works with IORedis when using the Redis URL
const redisUrl = process.env.UPSTASH_REDIS_REST_URL || '';
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN || '';

// BullMQ connection configuration for Upstash Redis
// Parse URL only if it's a valid URL
let connectionConfig: any;
try {
  if (redisUrl && redisUrl.startsWith('http')) {
    const parsedUrl = new URL(redisUrl);
    connectionConfig = {
      host: parsedUrl.hostname,
      port: parseInt(parsedUrl.port || '6379'),
      password: redisToken,
      tls: {
        rejectUnauthorized: false
      },
      maxRetriesPerRequest: null,
    };
  } else {
    // Fallback for development/demo mode
    connectionConfig = {
      host: 'localhost',
      port: 6379,
      maxRetriesPerRequest: null,
    };
  }
} catch (error) {
  // Fallback for invalid URL
  connectionConfig = {
    host: 'localhost',
    port: 6379,
    maxRetriesPerRequest: null,
  };
}

export const connection = connectionConfig;

// Queue names
export const QUEUE_NAMES = {
  GENAI: 'genai-queue',
  YAKOA: 'yakoa-queue',
  REGISTRAR: 'registrar-queue',
  NOTIFICATION: 'notification-queue',
} as const;

// Job data types
export interface GenAIJobData {
  jobId: string;
  userId: string;
  mode: 'text2image' | 'text2text' | 'image2image' | 'text2video';
  prompt: string;
  inputUrl?: string;
  options?: Record<string, any>;
}

export interface YakoaJobData {
  jobId: string;
  userId: string;
  url: string;
  metadata?: {
    title?: string;
    creator?: string;
  };
}

export interface RegistrarJobData {
  jobId: string;
  userId: string;
  assetId: string;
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
}

export interface NotificationJobData {
  jobId: string;
  userId: string;
  type: 'email' | 'webhook';
  recipient: string;
  message: string;
  data?: Record<string, any>;
}

// Create queues
const queueConfig = {
  connection,
  defaultJobOptions: {
    attempts: parseInt(process.env.WORKER_MAX_RETRIES || '3'),
    backoff: {
      type: 'exponential' as const,
      delay: 5000,
    },
    removeOnComplete: {
      count: 100,
      age: 24 * 3600, // 24 hours
    },
    removeOnFail: {
      count: 500,
      age: 7 * 24 * 3600, // 7 days
    },
  },
};

export const genAIQueue = new Queue<GenAIJobData>(QUEUE_NAMES.GENAI, queueConfig);
export const yakoaQueue = new Queue<YakoaJobData>(QUEUE_NAMES.YAKOA, queueConfig);
export const registrarQueue = new Queue<RegistrarJobData>(QUEUE_NAMES.REGISTRAR, queueConfig);
export const notificationQueue = new Queue<NotificationJobData>(QUEUE_NAMES.NOTIFICATION, queueConfig);

// Queue events for monitoring
export const genAIEvents = new QueueEvents(QUEUE_NAMES.GENAI, queueConfig);
export const yakoaEvents = new QueueEvents(QUEUE_NAMES.YAKOA, queueConfig);
export const registrarEvents = new QueueEvents(QUEUE_NAMES.REGISTRAR, queueConfig);

// Helper functions
export async function addGenAIJob(data: GenAIJobData) {
  return await genAIQueue.add('generate', data, {
    jobId: data.jobId,
  });
}

export async function addYakoaJob(data: YakoaJobData) {
  return await yakoaQueue.add('verify', data, {
    jobId: data.jobId,
  });
}

export async function addRegistrarJob(data: RegistrarJobData) {
  return await registrarQueue.add('register', data, {
    jobId: data.jobId,
  });
}

export async function addNotificationJob(data: NotificationJobData) {
  return await notificationQueue.add('notify', data);
}

export async function getJobStatus(queueName: string, jobId: string) {
  let queue: Queue;
  
  switch (queueName) {
    case QUEUE_NAMES.GENAI:
      queue = genAIQueue;
      break;
    case QUEUE_NAMES.YAKOA:
      queue = yakoaQueue;
      break;
    case QUEUE_NAMES.REGISTRAR:
      queue = registrarQueue;
      break;
    default:
      throw new Error(`Unknown queue: ${queueName}`);
  }

  const job = await queue.getJob(jobId);
  
  if (!job) {
    return null;
  }

  const state = await job.getState();
  const progress = job.progress;
  const failedReason = job.failedReason;

  return {
    id: job.id,
    name: job.name,
    data: job.data,
    state,
    progress,
    failedReason,
    attemptsMade: job.attemptsMade,
    timestamp: job.timestamp,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
  };
}

export async function removeJob(queueName: string, jobId: string) {
  let queue: Queue;
  
  switch (queueName) {
    case QUEUE_NAMES.GENAI:
      queue = genAIQueue;
      break;
    case QUEUE_NAMES.YAKOA:
      queue = yakoaQueue;
      break;
    case QUEUE_NAMES.REGISTRAR:
      queue = registrarQueue;
      break;
    default:
      throw new Error(`Unknown queue: ${queueName}`);
  }

  const job = await queue.getJob(jobId);
  if (job) {
    await job.remove();
  }
}

// Graceful shutdown
export async function closeQueues() {
  await genAIQueue.close();
  await yakoaQueue.close();
  await registrarQueue.close();
  await notificationQueue.close();
  
  await genAIEvents.close();
  await yakoaEvents.close();
  await registrarEvents.close();
}
