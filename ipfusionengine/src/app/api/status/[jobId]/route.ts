import { NextRequest, NextResponse } from 'next/server';
import orchestrator from '@/lib/orchestrator';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  try {
    const { jobId } = await params;

    // Get job details
    const job = await orchestrator.getJob(jobId);

    if (!job) {
      return NextResponse.json(
        { error: 'Job not found' },
        { status: 404 }
      );
    }

    // Format response based on job type
    const response: any = {
      jobId: job.id,
      type: job.type,
      status: job.status,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
    };

    // Add type-specific data
    switch (job.type) {
      case 'GENERATE':
        response.mode = job.mode;
        response.prompt = job.inputPrompt;
        response.outputUrl = job.outputUrl;
        response.storyAssetId = job.storyAssetId;
        response.abvJobId = job.abvJobId;
        break;

      case 'VERIFY':
        response.inputUrl = job.inputUrl;
        response.yakoaResult = job.yakoaResult;
        if (job.yakoaResult) {
          const result = job.yakoaResult as any;
          response.originalityScore = result.originalityScore;
          response.isOriginal = result.isOriginal;
          response.shouldRegister = result.recommendations?.shouldRegister;
          response.matches = result.matches;
        }
        break;

      case 'REGISTER':
        response.inputUrl = job.inputUrl;
        response.storyAssetId = job.storyAssetId;
        break;
    }

    // Add assets if completed
    if (job.assets && job.assets.length > 0) {
      response.assets = job.assets.map(asset => ({
        id: asset.id,
        ipfsCid: asset.ipfsCid,
        supabaseUrl: asset.supabaseUrl,
        storyAssetId: asset.storyAssetId,
        fileType: asset.fileType,
        fileSize: asset.fileSize?.toString(),
        metadata: asset.metadataJson,
        royalties: asset.royalties,
      }));
    }

    // Add error message if failed
    if (job.status === 'FAILED') {
      response.error = job.errorMessage;
    }

    // Add metadata
    response.metadata = job.metadata;

    return NextResponse.json(response);

  } catch (error) {
    console.error('Status API error:', error);

    return NextResponse.json(
      { error: 'Internal server error', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}
