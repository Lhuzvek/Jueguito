import { NextResponse } from 'next/server';

export function apiError(error: unknown) {
  const message = error instanceof Error
    ? error.message
    : typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
      ? error.message
      : 'UNKNOWN_ERROR';
  if (message.includes('UNAUTHORIZED')) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (message.includes('FORBIDDEN')) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (message.includes('NOT_FOUND') || message.includes('not ready')) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  if (message.includes('VERSION_CONFLICT')) return NextResponse.json({ error: 'version_conflict' }, { status: 409 });
  if (message.includes('CARD_NOT_IN_HAND')) return NextResponse.json({ error: 'card_not_in_hand' }, { status: 422 });
  if (message.includes('SELECTION_ALREADY_SUBMITTED')) return NextResponse.json({ error: 'selection_already_submitted' }, { status: 409 });
  if (message.includes('INVALID_NICKNAME')) return NextResponse.json({ error: 'invalid_nickname' }, { status: 422 });
  if (message.includes('configuration is missing') || message.includes('SUPABASE_NOT_CONFIGURED')) {
    return NextResponse.json({ error: 'supabase_not_configured' }, { status: 503 });
  }
  console.error('Online API error', error);
  return NextResponse.json({ error: 'internal_error' }, { status: 500 });
}
