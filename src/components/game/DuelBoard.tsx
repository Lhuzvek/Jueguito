import { useMemo, useState } from 'react';
import { Battlefield } from './Battlefield';
import { PlayerZone } from './PlayerZone';
import { ResultScreen } from './ResultScreen';
import { RoundHistory } from './RoundHistory';
import { CARD_DEFINITIONS } from '@/data/cards';
import { createInitialMatch, createRevanchaState, resolveRound } from '@/lib/game/engine';
import type { MatchState, RoundResolution } from '@/lib/game/types';

interface DuelBoardProps {
  playerAName: string;
  playerBName: string;
  onRestart: () => void;
}

export function DuelBoard({ playerAName, playerBName, onRestart }: DuelBoardProps) {
  const [match, setMatch] = useState<MatchState>(() => createInitialMatch(playerAName, playerBName));
  const [selectedA, setSelectedA] = useState<string | null>(null);
  const [selectedB, setSelectedB] = useState<string | null>(null);
  const [phase, setPhase] = useState<'choosing' | 'resolved'>('choosing');
  const [lastResolution, setLastResolution] = useState<RoundResolution | null>(null);

  const playerA = match.players.playerA;
  const playerB = match.players.playerB;
  const playerAHand = useMemo(() => playerA.hand.map((cardId) => CARD_DEFINITIONS[cardId]).filter(Boolean), [playerA.hand]);
  const playerBHand = useMemo(() => playerB.hand.map((cardId) => CARD_DEFINITIONS[cardId]).filter(Boolean), [playerB.hand]);
  const bothReady = Boolean(selectedA && selectedB);
  const displayedRoundNumber = phase === 'resolved' && lastResolution ? lastResolution.roundNumber : match.roundNumber;

  function selectCard(player: 'playerA' | 'playerB', cardId: string) {
    if (phase === 'resolved') return;
    if (player === 'playerA') setSelectedA(cardId);
    else setSelectedB(cardId);
  }

  function revealAndResolveRound() {
    if (!selectedA || !selectedB) return;
    const nextState = resolveRound(match, { playerId: 'playerA', cardId: selectedA }, { playerId: 'playerB', cardId: selectedB });
    setMatch(nextState);
    setLastResolution(nextState.lastRound ?? null);
    setPhase('resolved');
  }

  function prepareNextRound() {
    setSelectedA(null);
    setSelectedB(null);
    setLastResolution(null);
    setPhase('choosing');
  }

  function clearSelections() {
    setSelectedA(null);
    setSelectedB(null);
  }

  function handleRevancha() {
    setMatch(createRevanchaState(match));
    setSelectedA(null);
    setSelectedB(null);
    setLastResolution(null);
    setPhase('choosing');
  }

  const winnerName = match.winner === 'playerA' ? playerA.name : match.winner === 'playerB' ? playerB.name : null;
  if (match.isFinished && winnerName) {
    return <ResultScreen winnerName={winnerName} roundsPlayed={match.history.length} finalRound={match.lastRound ?? null} onRevancha={handleRevancha} onRestart={onRestart} />;
  }

  return (
    <div className="pb-8">
      <header className="mb-3 flex flex-col gap-3 rounded-[1.5rem] border border-white/10 bg-slate-950/75 p-4 shadow-2xl shadow-black/30 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-200">Mesa de pruebas local</span>
            <span className="text-xs text-slate-600">Ambas manos visibles · mismo dispositivo</span>
          </div>
          <h1 className="mt-2 text-xl font-black tracking-tight text-white">Duelo elemental</h1>
          <p className="mt-1 text-sm text-slate-400">{phase === 'choosing' ? 'Elegí una carta para cada jugador. Las selecciones se preparan boca abajo.' : 'Las cartas fueron reveladas. Revisá el resultado antes de continuar.'}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-300 text-xl font-black text-slate-950">{displayedRoundNumber}</div>
          <div><div className="text-[9px] font-bold uppercase tracking-[0.2em] text-slate-600">Ronda</div><div className="text-sm font-bold text-slate-200">{phase === 'choosing' ? 'Preparación' : 'Revelación'}</div></div>
        </div>
      </header>

      <div className="grid gap-3 2xl:grid-cols-[minmax(0,1fr)_18rem]">
        <main className="min-w-0 space-y-3">
          <PlayerZone player={playerA} cards={playerAHand} role="rival" hasPreparedCard={Boolean(selectedA)} disabled={phase === 'resolved'} onSelectCard={(cardId) => selectCard('playerA', cardId)} />

          <Battlefield playerAName={playerA.name} playerBName={playerB.name} playerAReady={Boolean(selectedA)} playerBReady={Boolean(selectedB)} resolution={lastResolution} phase={phase} />

          <PlayerZone player={playerB} cards={playerBHand} role="local" hasPreparedCard={Boolean(selectedB)} disabled={phase === 'resolved'} onSelectCard={(cardId) => selectCard('playerB', cardId)} />

          <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-2xl border border-white/10 bg-slate-950/90 p-3 shadow-2xl shadow-black/50 backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <div className="px-2 text-sm text-slate-400">
              {phase === 'resolved' ? 'Resultado guardado. Las cartas jugadas ya están en descarte.' : bothReady ? 'Ambas cartas están preparadas. Ya podés revelar.' : !selectedA && !selectedB ? 'Esperando las dos selecciones.' : `Esperando a ${!selectedA ? playerA.name : playerB.name}.`}
            </div>
            <div className="flex gap-2">
              {phase === 'choosing' && (selectedA || selectedB) && <button className="rounded-xl border border-slate-700 px-4 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:bg-slate-900" onClick={clearSelections} type="button">Reiniciar selección</button>}
              <button className="flex-1 rounded-xl bg-cyan-300 px-5 py-3 text-sm font-black text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-600 sm:flex-none" onClick={phase === 'resolved' ? prepareNextRound : revealAndResolveRound} disabled={phase === 'choosing' && !bothReady} type="button">
                {phase === 'resolved' ? 'Siguiente ronda' : 'Revelar y resolver'}
              </button>
            </div>
          </div>
        </main>

        <RoundHistory history={match.history} playerAName={playerA.name} playerBName={playerB.name} />
      </div>
    </div>
  );
}
