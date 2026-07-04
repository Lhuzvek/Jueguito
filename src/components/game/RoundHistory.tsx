import type { RoundResolution } from '@/lib/game/types';

interface RoundHistoryProps {
  history: RoundResolution[];
}

export function RoundHistory({ history }: RoundHistoryProps) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-900/80 p-4">
      <h3 className="text-lg font-semibold text-white">Historial</h3>
      <div className="mt-4 space-y-3">
        {history.length === 0 ? (
          <p className="text-sm text-slate-400">Aún no hay rondas jugadas.</p>
        ) : (
          history.map((round) => (
            <div key={`${round.roundNumber}-${round.playerAcardId}-${round.playerBcardId}`} className="rounded-xl border border-slate-800 bg-slate-950/80 p-3 text-sm text-slate-300">
              <div className="font-semibold text-white">Ronda {round.roundNumber}</div>
              <div className="mt-1">A: {round.playerAcardId} • B: {round.playerBcardId}</div>
              <div className="mt-1">Elemento: {round.playerAElement}/{round.playerBElement}</div>
              <div className="mt-1">Poder base: {round.playerAPower}/{round.playerBPower}</div>
              <div className="mt-1">Bonus elemental: {round.playerABonus}/{round.playerBBonus}</div>
              <div className="mt-1">Valor combate: {round.playerAValueCombate}/{round.playerBValueCombate}</div>
              <div className="mt-1">Efecto: {round.effectApplied}</div>
              <div className="mt-1">Daño final: A {round.damageToPlayerA} • B {round.damageToPlayerB}</div>
              <div className="mt-1">Resultado: {round.result}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
