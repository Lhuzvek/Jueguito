import { NextResponse } from 'next/server';
import { apiError } from '@/lib/online/http';
import { SupabaseMatchService } from '@/lib/online/service';
import { authenticateRequest, createSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: { matchId: string } }) {
  try {
    const playerId = await authenticateRequest(request);
    const service = new SupabaseMatchService(createSupabaseAdminClient());
    const authorizedView = await service.getMatchView(params.matchId, playerId);
    if (!authorizedView) return NextResponse.json({ error: 'match_initializing' }, { status: 409 });
    await service.recoverResolution(params.matchId);
    return NextResponse.json((await service.getMatchView(params.matchId, playerId)) ?? authorizedView);
  } catch (error) {
    return apiError(error);
  }
}
