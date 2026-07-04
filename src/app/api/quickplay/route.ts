import { NextResponse } from 'next/server';
import { apiError } from '@/lib/online/http';
import { SupabaseMatchService } from '@/lib/online/service';
import { authenticateRequest, createSupabaseAdminClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const playerId = await authenticateRequest(request);
    const body = (await request.json()) as { nickname?: unknown };
    const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';
    if (!nickname || nickname.length > 24) return NextResponse.json({ error: 'invalid_nickname' }, { status: 422 });
    const service = new SupabaseMatchService(createSupabaseAdminClient());
    return NextResponse.json(await service.joinQuickplay(playerId, nickname));
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const playerId = await authenticateRequest(request);
    const service = new SupabaseMatchService(createSupabaseAdminClient());
    await service.leaveQuickplay(playerId);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return apiError(error);
  }
}
