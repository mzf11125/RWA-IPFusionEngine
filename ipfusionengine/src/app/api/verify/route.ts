import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth, getOrCreateDemoUser } from '@/lib/auth';
import orchestrator from '@/lib/orchestrator';

const verifySchema = z.object({
  url: z.string().url(),
  metadata: z.object({
    title: z.string().optional(),
    creator: z.string().optional(),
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
    const validatedData = verifySchema.parse(body);

    // Enqueue job
    const result = await orchestrator.enqueueYakoaJob({
      userId,
      url: validatedData.url,
      metadata: validatedData.metadata,
    });

    return NextResponse.json({
      success: true,
      jobId: result.jobId,
      status: result.status,
      message: 'Verification job enqueued successfully. Poll /api/status/{jobId} for updates.',
    }, { status: 202 });

  } catch (error) {
    console.error('Verify API error:', error);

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
    endpoint: '/api/verify',
    method: 'POST',
    description: 'Verify content originality using Yakoa and get registration recommendations',
    parameters: {
      url: 'URL of the content to verify',
      metadata: {
        title: '(Optional) Title of the content',
        creator: '(Optional) Creator name',
      },
    },
    example: {
      url: 'https://example.com/my-artwork.jpg',
      metadata: {
        title: 'My Original Artwork',
        creator: 'Artist Name',
      },
    },
  });
}
