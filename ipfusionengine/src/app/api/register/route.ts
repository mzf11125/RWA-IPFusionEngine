import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth, getOrCreateDemoUser } from '@/lib/auth';
import orchestrator from '@/lib/orchestrator';

const registerSchema = z.object({
  jobId: z.string().optional(),
  contentUrl: z.string().url(),
  ipfsCid: z.string(),
  metadata: z.object({
    name: z.string(),
    description: z.string(),
    category: z.string().optional(),
    tags: z.array(z.string()).optional(),
  }),
  royaltyConfig: z.object({
    percentage: z.number().min(0).max(100),
    recipient: z.string(),
  }).optional(),
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate
    const auth = await requireAuth(request);
    if (auth instanceof NextResponse) {
      // For demo purposes, allow unauthenticated requests
      const demoUser = await getOrCreateDemoUser();
      var userId = demoUser.id;
    } else {
      var userId = auth.userId;
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = registerSchema.parse(body);

    // Enqueue registration job
    const result = await orchestrator.enqueueRegistrarJob({
      userId,
      jobId: validatedData.jobId,
      contentUrl: validatedData.contentUrl,
      ipfsCid: validatedData.ipfsCid,
      metadata: validatedData.metadata,
      royaltyConfig: validatedData.royaltyConfig,
    });

    return NextResponse.json({
      success: true,
      jobId: result.jobId,
      status: result.status,
      message: 'IP registration job enqueued successfully. Poll /api/status/{jobId} for updates.',
    }, { status: 202 });

  } catch (error) {
    console.error('Register API error:', error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    endpoint: '/api/register',
    method: 'POST',
    description: 'Register content as an IP asset on Story Protocol',
    parameters: {
      jobId: '(Optional) Link to existing job',
      contentUrl: 'URL of the content to register',
      ipfsCid: 'IPFS CID of the content',
      metadata: {
        name: 'Name of the IP asset',
        description: 'Description of the IP asset',
        category: '(Optional) Category',
        tags: '(Optional) Array of tags',
      },
      royaltyConfig: {
        percentage: '(Optional) Royalty percentage (0-100)',
        recipient: '(Optional) Recipient wallet address',
      },
    },
    example: {
      contentUrl: 'https://gateway.pinata.cloud/ipfs/Qm...',
      ipfsCid: 'QmXxx...',
      metadata: {
        name: 'My Verified Artwork',
        description: 'Original artwork verified via Yakoa',
        category: 'Digital Art',
        tags: ['original', 'verified'],
      },
      royaltyConfig: {
        percentage: 10,
        recipient: '0x...',
      },
    },
  });
}
