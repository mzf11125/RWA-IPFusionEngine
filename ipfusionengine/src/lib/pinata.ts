import pinataSDK from '@pinata/sdk';
import axios from 'axios';

if (!process.env.PINATA_API_KEY || !process.env.PINATA_SECRET_API_KEY) {
  throw new Error('Missing Pinata API credentials');
}

const pinata = new pinataSDK(
  process.env.PINATA_API_KEY,
  process.env.PINATA_SECRET_API_KEY
);

export interface PinataUploadResult {
  IpfsHash: string;
  PinSize: number;
  Timestamp: string;
  ipfsUrl: string;
  gatewayUrl: string;
}

/**
 * Pin file to IPFS via Pinata
 */
export async function pinFileToIPFS(
  fileBuffer: Buffer,
  fileName: string,
  metadata?: Record<string, any>
): Promise<PinataUploadResult> {
  try {
    const options = {
      pinataMetadata: {
        name: fileName,
        ...metadata,
      },
      pinataOptions: {
        cidVersion: 1 as const,
      },
    };

    // Create a readable stream from buffer
    const stream = require('stream');
    const readable = new stream.Readable();
    readable.push(fileBuffer);
    readable.push(null);

    const result = await pinata.pinFileToIPFS(readable, options);

    return {
      IpfsHash: result.IpfsHash,
      PinSize: result.PinSize,
      Timestamp: result.Timestamp,
      ipfsUrl: `ipfs://${result.IpfsHash}`,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
    };
  } catch (error) {
    console.error('Pinata upload error:', error);
    throw new Error(`Failed to pin file to IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Pin JSON metadata to IPFS via Pinata
 */
export async function pinJSONToIPFS(
  jsonData: Record<string, any>,
  name?: string
): Promise<PinataUploadResult> {
  try {
    const options = {
      pinataMetadata: {
        name: name || 'metadata.json',
      },
      pinataOptions: {
        cidVersion: 1 as const,
      },
    };

    const result = await pinata.pinJSONToIPFS(jsonData, options);

    return {
      IpfsHash: result.IpfsHash,
      PinSize: result.PinSize,
      Timestamp: result.Timestamp,
      ipfsUrl: `ipfs://${result.IpfsHash}`,
      gatewayUrl: `https://gateway.pinata.cloud/ipfs/${result.IpfsHash}`,
    };
  } catch (error) {
    console.error('Pinata JSON upload error:', error);
    throw new Error(`Failed to pin JSON to IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Unpin file from IPFS
 */
export async function unpinFromIPFS(ipfsHash: string): Promise<void> {
  try {
    await pinata.unpin(ipfsHash);
  } catch (error) {
    console.error('Pinata unpin error:', error);
    throw new Error(`Failed to unpin from IPFS: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Test Pinata authentication
 */
export async function testPinataAuth(): Promise<boolean> {
  try {
    await pinata.testAuthentication();
    return true;
  } catch (error) {
    console.error('Pinata auth test failed:', error);
    return false;
  }
}

/**
 * Download file from Supabase and pin to IPFS
 */
export async function downloadAndPinToIPFS(
  supabaseUrl: string,
  fileName: string
): Promise<PinataUploadResult> {
  try {
    // Download file from Supabase
    const response = await axios.get(supabaseUrl, {
      responseType: 'arraybuffer',
    });

    const fileBuffer = Buffer.from(response.data);

    // Pin to IPFS
    return await pinFileToIPFS(fileBuffer, fileName);
  } catch (error) {
    console.error('Download and pin error:', error);
    throw new Error(`Failed to download and pin: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export default pinata;
