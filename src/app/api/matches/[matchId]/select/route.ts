import { NextResponse } from 'next/server';
import { apiError } from '@/lib/online/http';
import { SupabaseMatchService } from '@/lib/online/service';
import type { SelectCardIntent } from '@/lib/online/contracts';
import { authenticateRequest, createSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request, { params }: { params: { matchId: string } }) {
  try {
    const playerId = await authenticateRequest(request);
    const body = (await request.json()) as Partial<SelectCardIntent>;
    if (
      typeof body.cardId !== 'string' ||
      !Number.isInteger(body.expectedStateVersion) ||
      typeof body.idempotencyKey !== 'string' ||
      !UUID_PATTERN.test(body.idempotencyKey)
    ) {
      return NextResponse.json({ error: 'invalid_intent' }, { status: 422 });
    }
    const service = new SupabaseMatchService(createSupabaseAdminClient());
    const view = await service.selectCard(params.matchId, playerId, body as SelectCardIntent);
    return NextResponse.json(view);
  } catch (error) {
    return apiError(error);
  }
}
