import { useMemo, useState } from 'react';
import { HandPanel } from './HandPanel';
import { RoundHistory } from './RoundHistory';
import { ResultScreen } from './ResultScreen';
import { CARD_DEFINITIONS } from '@/data/cards';
import { createInitialMatch, resolveRound, createRevanchaState } from '@/lib/game/engine';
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

  function handleSelectCard(player: 'playerA' | 'playerB', cardId: string) {
    if (phase === 'resolved') {
      return;
    }

    if (player === 'playerA') {
      setSelectedA(cardId);
      return;
    }

    setSelectedB(cardId);
  }

  function handleResolveRound() {
    if (!selectedA || !selectedB) {
      return;
    }

    const nextState = resolveRound(match, { playerId: 'playerA', cardId: selectedA }, { playerId: 'playerB', cardId: selectedB });
    setMatch(nextState);
    setLastResolution(nextState.lastRound ?? null);
    setPhase('resolved');
  }

  function resetRound() {
    setSelectedA(null);
    setSelectedB(null);
    setPhase('choosing');
  }

  function handleRevancha() {
    const revancha = createRevanchaState(match);
    setMatch(revancha);
    setSelectedA(null);
    setSelectedB(null);
    setPhase('choosing');
    setLastResolution(null);
  }

  const winnerName = match.winner === 'playerA' ? playerA.name : match.winner === 'playerB' ? playerB.name : null;

  if (match.isFinished && winnerName) {
    return <ResultScreen winnerName={winnerName} onRevancha={handleRevancha} onRestart={onRestart} />;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-3xl border border-slate-700 bg-slate-900/70 p-6 shadow-2xl shadow-black/30">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-300">Duelo local</p>
              <h2 className="text-2xl font-semibold text-white">{playerA.name} vs {playerB.name}</h2>
            </div>
            <div className="text-right">
              <p className="text-sm text-slate-400">Ronda</p>
              <p className="text-2xl font-semibold text-white">{match.roundNumber}</p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
              <h3 className="font-semibold text-white">{playerA.name}</h3>
              <p className="mt-2 text-sm text-slate-300">HP: {playerA.hp}</p>
              <p className="mt-2 text-sm text-slate-300">Mazo: {playerA.deck.length}</p>
              <p className="mt-2 text-sm text-slate-300">Mano: {playerA.hand.length}</p>
            </div>
            <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-4">
              <h3 className="font-semibold text-white">{playerB.name}</h3>
              <p className="mt-2 text-sm text-slate-300">HP: {playerB.hp}</p>
              <p className="mt-2 text-sm text-slate-300">Mazo: {playerB.deck.length}</p>
              <p className="mt-2 text-sm text-slate-300">Mano: {playerB.hand.length}</p>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <HandPanel cards={playerAHand} onSelectCard={(cardId) => handleSelectCard('playerA', cardId)} disabled={phase === 'resolved'} currentPlayerName={`${playerA.name} elige`} />
            <HandPanel cards={playerBHand} onSelectCard={(cardId) => handleSelectCard('playerB', cardId)} disabled={phase === 'resolved'} currentPlayerName={`${playerB.name} elige`} />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button className="rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950" onClick={handleResolveRound} disabled={!selectedA || !selectedB || phase === 'resolved'} type="button">
              Resolver ronda
            </button>
            <button className="rounded-xl border border-slate-600 px-4 py-3 font-semibold text-slate-100" onClick={resetRound} type="button">
              Limpiar selección
            </button>
          </div>

          {lastResolution && (
            <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-950/70 p-4 text-sm text-slate-300">
              <div className="font-semibold text-white">Última ronda</div>
              <div className="mt-2">A: {lastResolution.playerAcardId} • B: {lastResolution.playerBcardId}</div>
              <div className="mt-1">Valor combate: {lastResolution.playerAValueCombate}/{lastResolution.playerBValueCombate}</div>
              <div className="mt-1">Efecto aplicado: {lastResolution.effectApplied}</div>
              <div className="mt-1">Daño final: A {lastResolution.damageToPlayerA} • B {lastResolution.damageToPlayerB}</div>
              <div className="mt-1">Resultado: {lastResolution.result}</div>
            </div>
          )}
        </div>

        <RoundHistory history={match.history} />
      </div>
    </div>
  );
}
