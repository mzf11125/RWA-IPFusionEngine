import axios, { AxiosInstance } from 'axios';

if (!process.env.YAKOA_API_KEY) {
  throw new Error('Missing env.YAKOA_API_KEY');
}

const YAKOA_API_URL = process.env.YAKOA_API_URL || 'https://api.yakoa.com/v1';

export interface YakoaVerifyRequest {
  url?: string;
  fileHash?: string;
  metadata?: {
    title?: string;
    creator?: string;
    createdAt?: string;
  };
}

export interface YakoaVerifyResponse {
  verificationId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  originalityScore?: number;
  isOriginal?: boolean;
  matches?: Array<{
    url: string;
    similarity: number;
    source: string;
    timestamp: string;
  }>;
  recommendations?: {
    shouldRegister: boolean;
    confidence: number;
    reasons: string[];
  };
  metadata?: Record<string, any>;
  error?: string;
}

export interface YakoaStatusResponse {
  verificationId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  originalityScore?: number;
  isOriginal?: boolean;
  matches?: Array<{
    url: string;
    similarity: number;
    source: string;
    timestamp: string;
  }>;
  recommendations?: {
    shouldRegister: boolean;
    confidence: number;
    reasons: string[];
  };
  metadata?: Record<string, any>;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

class YakoaClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: YAKOA_API_URL,
      headers: {
        'Authorization': `Bearer ${process.env.YAKOA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Verify content originality
   */
  async verify(request: YakoaVerifyRequest): Promise<YakoaVerifyResponse> {
    try {
      const response = await this.client.post('/verify', request);
      return response.data;
    } catch (error) {
      console.error('Yakoa verify error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`Yakoa API error: ${error.response?.data?.message || error.message}`);
      }
      throw new Error('Failed to verify content via Yakoa');
    }
  }

  /**
   * Check verification status
   */
  async getVerificationStatus(verificationId: string): Promise<YakoaStatusResponse> {
    try {
      const response = await this.client.get(`/verifications/${verificationId}`);
      return response.data;
    } catch (error) {
      console.error('Yakoa status error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`Yakoa API error: ${error.response?.data?.message || error.message}`);
      }
      throw new Error('Failed to get verification status from Yakoa');
    }
  }

  /**
   * Upload file for verification
   */
  async uploadAndVerify(
    fileBuffer: Buffer,
    fileName: string,
    metadata?: YakoaVerifyRequest['metadata']
  ): Promise<YakoaVerifyResponse> {
    try {
      const formData = new FormData();
      const blob = new Blob([new Uint8Array(fileBuffer)]);
      formData.append('file', blob, fileName);
      
      if (metadata) {
        formData.append('metadata', JSON.stringify(metadata));
      }

      const response = await this.client.post('/verify/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      console.error('Yakoa upload and verify error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`Yakoa API error: ${error.response?.data?.message || error.message}`);
      }
      throw new Error('Failed to upload and verify content');
    }
  }

  /**
   * Poll verification until completion
   */
  async pollVerificationUntilComplete(
    verificationId: string,
    maxAttempts: number = 60,
    intervalMs: number = 5000
  ): Promise<YakoaStatusResponse> {
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const status = await this.getVerificationStatus(verificationId);

      if (status.status === 'completed') {
        return status;
      }

      if (status.status === 'failed') {
        throw new Error(`Verification failed: ${status.error || 'Unknown error'}`);
      }

      // Wait before next poll
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }

    throw new Error('Verification polling timeout');
  }

  /**
   * Calculate recommendation based on originality score
   */
  calculateRecommendation(originalityScore: number): {
    shouldRegister: boolean;
    confidence: number;
    reasons: string[];
  } {
    const reasons: string[] = [];
    let shouldRegister = false;
    let confidence = 0;

    if (originalityScore >= 90) {
      shouldRegister = true;
      confidence = 95;
      reasons.push('Highly original content with minimal similarity to existing works');
      reasons.push('Strong candidate for IP registration');
    } else if (originalityScore >= 75) {
      shouldRegister = true;
      confidence = 75;
      reasons.push('Original content with some common elements');
      reasons.push('Recommended for IP registration with proper attribution');
    } else if (originalityScore >= 60) {
      shouldRegister = false;
      confidence = 50;
      reasons.push('Moderate originality - review matches carefully');
      reasons.push('Consider modifications before registration');
    } else {
      shouldRegister = false;
      confidence = 25;
      reasons.push('Low originality score - significant similarity detected');
      reasons.push('Not recommended for IP registration without major revisions');
    }

    return { shouldRegister, confidence, reasons };
  }
}

export const yakoaClient = new YakoaClient();
export default yakoaClient;
