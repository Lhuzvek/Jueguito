import type { FormEvent } from 'react';
import { useI18n } from '@/lib/i18n/useI18n';

interface NicknameScreenProps {
  playerAName: string;
  playerBName: string;
  onChange: (player: 'playerA' | 'playerB', value: string) => void;
  onStart: () => void;
}

export function NicknameScreen({ playerAName, playerBName, onChange, onStart }: NicknameScreenProps) {
  const { t } = useI18n();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    onStart();
  }

  return (
    <section className="rounded-3xl border border-slate-700 bg-slate-900/70 p-8 shadow-2xl shadow-black/30">
      <h2 className="text-2xl font-semibold text-white">{t('nickname.title')}</h2>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm text-slate-300">
          {t('nickname.player1')}
          <input
            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none ring-0"
            value={playerAName}
            onChange={(event) => onChange('playerA', event.target.value)}
            placeholder={t('nickname.player1')}
          />
        </label>
        <label className="block text-sm text-slate-300">
          {t('nickname.player2')}
          <input
            className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none ring-0"
            value={playerBName}
            onChange={(event) => onChange('playerB', event.target.value)}
            placeholder={t('nickname.player2')}
          />
        </label>
        <button className="rounded-xl bg-cyan-500 px-4 py-3 font-semibold text-slate-950 transition hover:bg-cyan-400" type="submit">
          {t('nickname.start')}
        </button>
      </form>
    </section>
  );
}
