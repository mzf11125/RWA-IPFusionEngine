import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAuth, getOrCreateDemoUser } from '@/lib/auth';
import orchestrator from '@/lib/orchestrator';

const generateSchema = z.object({
  mode: z.enum(['text2image', 'text2text', 'image2image', 'text2video']),
  prompt: z.string().min(1).max(5000),
  inputUrl: z.string().url().optional(),
  options: z.object({
    name: z.string().optional(),
    description: z.string().optional(),
    category: z.string().optional(),
    tags: z.array(z.string()).optional(),
    width: z.number().optional(),
    height: z.number().optional(),
    steps: z.number().optional(),
    guidanceScale: z.number().optional(),
    negativePrompt: z.string().optional(),
    seed: z.number().optional(),
    model: z.string().optional(),
    royalty: z.object({
      percentage: z.number().min(0).max(100),
      recipient: z.string(),
    }).optional(),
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
    const validatedData = generateSchema.parse(body);

    // Enqueue job
    const result = await orchestrator.enqueueGenAIJob({
      userId,
      mode: validatedData.mode,
      prompt: validatedData.prompt,
      inputUrl: validatedData.inputUrl,
      options: validatedData.options,
    });

    return NextResponse.json({
      success: true,
      jobId: result.jobId,
      status: result.status,
      message: 'Generation job enqueued successfully. Poll /api/status/{jobId} for updates.',
    }, { status: 202 });

  } catch (error) {
    console.error('Generate API error:', error);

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
    endpoint: '/api/generate',
    method: 'POST',
    description: 'Generate content using ABV.dev GenAI and auto-register to Story Protocol',
    parameters: {
      mode: 'Mode of generation (text2image, text2text, image2image, text2video)',
      prompt: 'Generation prompt',
      inputUrl: '(Optional) Input image URL for image2image mode',
      options: {
        name: '(Optional) Name for the generated asset',
        description: '(Optional) Description for the generated asset',
        category: '(Optional) Category',
        tags: '(Optional) Array of tags',
        width: '(Optional) Image width',
        height: '(Optional) Image height',
        steps: '(Optional) Generation steps',
        guidanceScale: '(Optional) Guidance scale',
        negativePrompt: '(Optional) Negative prompt',
        seed: '(Optional) Random seed',
        model: '(Optional) Model to use',
        royalty: {
          percentage: 'Royalty percentage (0-100)',
          recipient: 'Recipient wallet address',
        },
      },
    },
    example: {
      mode: 'text2image',
      prompt: 'A futuristic city with flying cars at sunset',
      options: {
        name: 'Futuristic City',
        description: 'AI-generated artwork of a futuristic cityscape',
        category: 'Digital Art',
        tags: ['ai-art', 'sci-fi', 'cityscape'],
        width: 1024,
        height: 1024,
        royalty: {
          percentage: 5,
          recipient: '0x...',
        },
      },
    },
  });
}
