interface ResultScreenProps {
  winnerName: string;
  onRevancha: () => void;
  onRestart: () => void;
}

export function ResultScreen({ winnerName, onRevancha, onRestart }: ResultScreenProps) {
  return (
    <section className="rounded-3xl border border-slate-700 bg-slate-900/70 p-8 shadow-2xl shadow-black/30">
      <h2 className="text-3xl font-semibold text-white">Victoria</h2>
      <p className="mt-4 text-lg text-slate-300">{winnerName} gana la partida.</p>
      <div className="mt-6 flex gap-3">
        <button className="rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950" onClick={onRevancha} type="button">
          Revancha
        </button>
        <button className="rounded-xl border border-slate-600 px-4 py-3 font-semibold text-slate-100" onClick={onRestart} type="button">
          Volver al inicio
        </button>
      </div>
    </section>
  );
}
