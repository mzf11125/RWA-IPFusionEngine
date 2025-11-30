import axios, { AxiosInstance } from 'axios';

if (!process.env.ABV_API_KEY) {
  throw new Error('Missing env.ABV_API_KEY');
}

const ABV_API_URL = process.env.ABV_API_URL || 'https://api.abv.dev/v1';

export interface ABVGenerateRequest {
  mode: 'text2image' | 'text2text' | 'image2image' | 'text2video';
  prompt: string;
  options?: {
    width?: number;
    height?: number;
    steps?: number;
    guidanceScale?: number;
    negativePrompt?: string;
    seed?: number;
    model?: string;
  };
  storyProtocol?: {
    autoRegister?: boolean;
    metadata?: {
      name: string;
      description: string;
      category?: string;
      tags?: string[];
    };
    royalty?: {
      percentage: number;
      recipient: string;
    };
  };
}

export interface ABVGenerateResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  outputUrl?: string;
  storyAssetId?: string;
  metadata?: Record<string, any>;
  error?: string;
}

export interface ABVJobStatusResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  outputUrl?: string;
  outputUrls?: string[];
  storyAssetId?: string;
  storyTxHash?: string;
  metadata?: Record<string, any>;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

class ABVClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: ABV_API_URL,
      headers: {
        'Authorization': `Bearer ${process.env.ABV_API_KEY}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Generate content using ABV.dev GenAI
   */
  async generate(request: ABVGenerateRequest): Promise<ABVGenerateResponse> {
    try {
      const response = await this.client.post('/generate', request);
      return response.data;
    } catch (error) {
      console.error('ABV generate error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`ABV API error: ${error.response?.data?.message || error.message}`);
      }
      throw new Error('Failed to generate content via ABV');
    }
  }

  /**
   * Check job status
   */
  async getJobStatus(jobId: string): Promise<ABVJobStatusResponse> {
    try {
      const response = await this.client.get(`/jobs/${jobId}`);
      return response.data;
    } catch (error) {
      console.error('ABV job status error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`ABV API error: ${error.response?.data?.message || error.message}`);
      }
      throw new Error('Failed to get job status from ABV');
    }
  }

  /**
   * Register content to Story Protocol via ABV.dev
   */
  async registerToStory(params: {
    contentUrl: string;
    metadata: {
      name: string;
      description: string;
      category?: string;
      tags?: string[];
      creator?: string;
    };
    royalty?: {
      percentage: number;
      recipient: string;
    };
  }): Promise<{ assetId: string; txHash: string }> {
    try {
      const response = await this.client.post('/story/register', params);
      return response.data;
    } catch (error) {
      console.error('ABV Story registration error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`Story registration error: ${error.response?.data?.message || error.message}`);
      }
      throw new Error('Failed to register to Story Protocol');
    }
  }

  /**
   * Poll job until completion
   */
  async pollJobUntilComplete(
    jobId: string,
    maxAttempts: number = 60,
    intervalMs: number = 5000
  ): Promise<ABVJobStatusResponse> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const status = await this.getJobStatus(jobId);

      if (status.status === 'completed') {
        return status;
      }

      if (status.status === 'failed') {
        throw new Error(`Job failed: ${status.error || 'Unknown error'}`);
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }

    throw new Error('Job polling timeout');
  }
}

export const abvClient = new ABVClient();
export default abvClient;
