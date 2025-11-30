import axios, { AxiosInstance } from 'axios';

// Story Protocol integration via direct SDK calls
// This is used as a fallback or for more granular control
// Primary path is via ABV.dev auto-registration

if (!process.env.STORY_PROTOCOL_RPC_URL) {
  console.warn('Missing env.STORY_PROTOCOL_RPC_URL - Story Protocol direct integration disabled');
}

const STORY_RPC_URL = process.env.STORY_PROTOCOL_RPC_URL || 'https://rpc.story.foundation';
const STORY_REGISTRY_ADDRESS = process.env.STORY_PROTOCOL_REGISTRY_ADDRESS;
const STORY_CHAIN_ID = process.env.STORY_PROTOCOL_CHAIN_ID || '1513';

export interface StoryMetadata {
  name: string;
  description: string;
  category?: string;
  tags?: string[];
  creator?: string;
  contentUrl: string;
  contentHash?: string;
  ipfsCid?: string;
}

export interface StoryRoyaltyConfig {
  percentage: number; // 0-100
  recipient: string; // Wallet address
  tokenAddress?: string;
}

export interface StoryRegisterResponse {
  assetId: string;
  txHash: string;
  tokenId?: string;
  registryAddress: string;
  metadata: StoryMetadata;
}

class StoryClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: STORY_RPC_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Register IP asset to Story Protocol
   * Note: In production, this would use the Story Protocol SDK
   * For now, this is a placeholder that documents the expected flow
   */
  async registerIPAsset(
    metadata: StoryMetadata,
    royaltyConfig?: StoryRoyaltyConfig
  ): Promise<StoryRegisterResponse> {
    try {
      // In a real implementation, this would:
      // 1. Connect to Story Protocol smart contracts
      // 2. Call the IP registry contract
      // 3. Mint the IP asset NFT
      // 4. Set royalty configuration
      // 5. Emit events and return transaction hash

      console.log('Registering IP asset to Story Protocol:', {
        metadata,
        royaltyConfig,
      });

      // Placeholder response - replace with actual Story SDK calls
      const mockResponse: StoryRegisterResponse = {
        assetId: `story-asset-${Date.now()}`,
        txHash: `0x${Math.random().toString(16).slice(2)}`,
        tokenId: `${Date.now()}`,
        registryAddress: STORY_REGISTRY_ADDRESS || '0x...',
        metadata,
      };

      return mockResponse;
    } catch (error) {
      console.error('Story Protocol registration error:', error);
      throw new Error(
        `Failed to register IP asset: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Get IP asset details from Story Protocol
   */
  async getIPAsset(assetId: string): Promise<{
    assetId: string;
    owner: string;
    metadata: StoryMetadata;
    royaltyConfig?: StoryRoyaltyConfig;
    createdAt: string;
  }> {
    try {
      // Placeholder - replace with actual Story SDK calls
      console.log('Fetching IP asset from Story Protocol:', assetId);

      throw new Error('Not implemented - use Story Protocol SDK');
    } catch (error) {
      console.error('Story Protocol fetch error:', error);
      throw new Error(
        `Failed to fetch IP asset: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Update IP asset metadata
   */
  async updateIPAssetMetadata(
    assetId: string,
    metadata: Partial<StoryMetadata>
  ): Promise<{ txHash: string }> {
    try {
      // Placeholder - replace with actual Story SDK calls
      console.log('Updating IP asset metadata:', { assetId, metadata });

      throw new Error('Not implemented - use Story Protocol SDK');
    } catch (error) {
      console.error('Story Protocol update error:', error);
      throw new Error(
        `Failed to update IP asset: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Set or update royalty configuration
   */
  async setRoyaltyConfig(
    assetId: string,
    royaltyConfig: StoryRoyaltyConfig
  ): Promise<{ txHash: string }> {
    try {
      // Placeholder - replace with actual Story SDK calls
      console.log('Setting royalty config:', { assetId, royaltyConfig });

      throw new Error('Not implemented - use Story Protocol SDK');
    } catch (error) {
      console.error('Story Protocol royalty config error:', error);
      throw new Error(
        `Failed to set royalty config: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Prepare metadata for Story Protocol
   */
  prepareMetadata(params: {
    name: string;
    description: string;
    contentUrl: string;
    ipfsCid?: string;
    category?: string;
    tags?: string[];
    creator?: string;
  }): StoryMetadata {
    return {
      name: params.name,
      description: params.description,
      contentUrl: params.contentUrl,
      ipfsCid: params.ipfsCid,
      category: params.category || 'RWA',
      tags: params.tags || [],
      creator: params.creator,
    };
  }
}

export const storyClient = new StoryClient();
export default storyClient;
