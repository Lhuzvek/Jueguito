'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { OnlineDuelBoard } from './OnlineDuelBoard';
import type { MatchView, QuickplayResult } from '@/lib/online/contracts';
import { getSupabaseBrowserClient } from '@/lib/supabase/browser';
import { useI18n } from '@/lib/i18n/useI18n';

type Screen = 'entry' | 'waiting' | 'playing';

async function apiRequest<T>(path: string, session: Session, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${session.access_token}`,
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => ({ error: 'request_failed' }))) as { error?: string };
    throw new Error(body.error ?? 'request_failed');
  }
  return response.json() as Promise<T>;
}

export function QuickplayClient() {
  const { t } = useI18n();
  const [nickname, setNickname] = useState('');
  const [screen, setScreen] = useState<Screen>('entry');
  const [session, setSession] = useState<Session | null>(null);
  const [matchId, setMatchId] = useState<string | null>(null);
  const [view, setView] = useState<MatchView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const visibleError = error === 'invalid_nickname' || error === 'supabase_not_configured' || error === 'auth_failed' ? error : 'generic';

  const loadMatch = useCallback(async (activeSession: Session, activeMatchId: string) => {
    try {
      const nextView = await apiRequest<MatchView>(`/api/matches/${activeMatchId}`, activeSession);
      setView(nextView);
      setScreen('playing');
    } catch (loadError) {
      if (!(loadError instanceof Error) || loadError.message !== 'match_initializing') throw loadError;
    }
  }, []);

  const joinQueue = useCallback(async (activeSession: Session, activeNickname: string) => {
    const result = await apiRequest<QuickplayResult>('/api/quickplay', activeSession, {
      method: 'POST',
      body: JSON.stringify({ nickname: activeNickname }),
    });
    if (result.status === 'matched' && result.matchId) {
      setMatchId(result.matchId);
      await loadMatch(activeSession, result.matchId);
    }
  }, [loadMatch]);

  useEffect(() => {
    if (screen !== 'waiting' || !session) return;
    const interval = window.setInterval(() => {
      void joinQueue(session, nickname).catch((pollError: unknown) => setError(pollError instanceof Error ? pollError.message : 'request_failed'));
    }, 2000);
    return () => window.clearInterval(interval);
  }, [joinQueue, nickname, screen, session]);

  useEffect(() => {
    if (!session) return;
    const supabase = getSupabaseBrowserClient();
    supabase.realtime.setAuth(session.access_token);
    const channel = supabase
      .channel(`player:${session.user.id}`, { config: { private: true } })
      .on('broadcast', { event: '*' }, () => {
        if (matchId) void loadMatch(session, matchId).catch(() => undefined);
        else if (screen === 'waiting') void joinQueue(session, nickname).catch(() => undefined);
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [joinQueue, loadMatch, matchId, nickname, screen, session]);

  useEffect(() => {
    if (screen !== 'playing' || !session || !matchId) return;
    const interval = window.setInterval(() => {
      void loadMatch(session, matchId).catch(() => undefined);
    }, 3000);
    return () => window.clearInterval(interval);
  }, [loadMatch, matchId, screen, session]);

  async function play() {
    const cleanNickname = nickname.trim();
    if (!cleanNickname || cleanNickname.length > 24) {
      setError('invalid_nickname');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const supabase = getSupabaseBrowserClient();
      let activeSession = session;
      if (!activeSession) {
        const { data, error: authError } = await supabase.auth.signInAnonymously();
        if (authError || !data.session) throw authError ?? new Error('auth_failed');
        activeSession = data.session;
      }
      setSession(activeSession);
      setScreen('waiting');
      await joinQueue(activeSession, cleanNickname);
    } catch (playError) {
      setScreen('entry');
      const message = playError instanceof Error ? playError.message : 'request_failed';
      setError(message.includes('configuration is missing') ? 'supabase_not_configured' : message);
    } finally {
      setBusy(false);
    }
  }

  async function cancelWaiting() {
    if (session) await apiRequest<void>('/api/quickplay', session, { method: 'DELETE' }).catch(() => undefined);
    setScreen('entry');
    setMatchId(null);
    setView(null);
  }

  const refresh = useCallback(async () => {
    if (session && matchId) await loadMatch(session, matchId);
  }, [loadMatch, matchId, session]);

  if (screen === 'playing' && session && matchId && view) {
    return <OnlineDuelBoard session={session} view={view} onViewChange={setView} onRefresh={refresh} onExit={cancelWaiting} />;
  }

  return (
    <main className="grid min-h-[calc(100vh-5rem)] place-items-center px-4 py-12">
      <section className="w-full max-w-lg rounded-[2rem] border border-cyan-300/15 bg-slate-950/80 p-6 shadow-2xl shadow-cyan-950/30 sm:p-8">
        <div className="text-[10px] font-black uppercase tracking-[0.3em] text-cyan-300">{t('quickplay.eyebrow')}</div>
        <h1 className="mt-3 text-3xl font-black text-white">{t('quickplay.title')}</h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">{t('quickplay.description')}</p>

        {screen === 'entry' ? (
          <div className="mt-7 space-y-4">
            <label className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">{t('quickplay.nickname')}</span>
              <input className="w-full rounded-xl border border-white/10 bg-slate-900 px-4 py-3 text-white outline-none transition focus:border-cyan-300/50" maxLength={24} value={nickname} onChange={(event) => setNickname(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void play(); }} />
            </label>
            <button className="w-full rounded-xl bg-cyan-300 px-5 py-3 font-black text-slate-950 transition hover:bg-cyan-200 disabled:opacity-50" disabled={busy} onClick={() => void play()} type="button">{busy ? t('quickplay.connecting') : t('quickplay.play')}</button>
          </div>
        ) : (
          <div className="mt-8 text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-cyan-300/15 border-t-cyan-300" />
            <h2 className="mt-5 text-lg font-black text-white">{t('quickplay.waiting')}</h2>
            <p className="mt-2 text-sm text-slate-500">{t('quickplay.waitingHelp')}</p>
            <button className="mt-6 rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-900" onClick={() => void cancelWaiting()} type="button">{t('quickplay.cancel')}</button>
          </div>
        )}

        {error && <p className="mt-4 rounded-xl border border-rose-400/20 bg-rose-400/10 p-3 text-sm text-rose-200">{t(`quickplay.error.${visibleError}` as Parameters<typeof t>[0])}</p>}
      </section>
    </main>
  );
}
