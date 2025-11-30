import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export interface AuthenticatedRequest extends NextRequest {
  userId?: string;
  user?: {
    id: string;
    name: string | null;
    email: string | null;
    wallet: string | null;
  };
}

/**
 * Authenticate API requests using API key
 */
export async function authenticate(request: NextRequest): Promise<{
  userId: string;
  user: {
    id: string;
    name: string | null;
    email: string | null;
    wallet: string | null;
  };
} | null> {
  const apiKey = request.headers.get('x-api-key') || request.headers.get('authorization')?.replace('Bearer ', '');

  if (!apiKey) {
    return null;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { apiKey },
      select: {
        id: true,
        name: true,
        email: true,
        wallet: true,
      },
    });

    if (!user) {
      return null;
    }

    return {
      userId: user.id,
      user,
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return null;
  }
}

/**
 * Require authentication middleware
 */
export async function requireAuth(request: NextRequest) {
  const auth = await authenticate(request);

  if (!auth) {
    return NextResponse.json(
      { error: 'Unauthorized. Please provide a valid API key.' },
      { status: 401 }
    );
  }

  return auth;
}

/**
 * Create or get demo user (for testing without auth)
 */
export async function getOrCreateDemoUser() {
  let user = await prisma.user.findFirst({
    where: { email: 'demo@rwafusion.dev' },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: 'Demo User',
        email: 'demo@rwafusion.dev',
      },
    });
  }

  return user;
}
