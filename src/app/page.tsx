"use client";

import { useState } from 'react';
import { LandingScreen } from '@/components/game/LandingScreen';
import { NicknameScreen } from '@/components/game/NicknameScreen';
import { DuelBoard } from '@/components/game/DuelBoard';
import { useI18n } from '@/lib/i18n/useI18n';

export default function HomePage() {
  const { t } = useI18n();
  const [step, setStep] = useState<'landing' | 'nicknames' | 'duel'>('landing');
  const [playerAName, setPlayerAName] = useState('');
  const [playerBName, setPlayerBName] = useState('');

  function startDuel() {
    if (!playerAName.trim()) setPlayerAName(t('nickname.player1'));
    if (!playerBName.trim()) setPlayerBName(t('nickname.player2'));
    setStep('duel');
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        {step === 'landing' && (
          <>
            <LandingScreen />
            <button className="w-fit rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-slate-950" onClick={() => setStep('nicknames')} type="button">
              {t('landing.start')}
            </button>
          </>
        )}

        {step === 'nicknames' && (
          <NicknameScreen
            playerAName={playerAName}
            playerBName={playerBName}
            onChange={(player, value) => {
              if (player === 'playerA') {
                setPlayerAName(value);
              } else {
                setPlayerBName(value);
              }
            }}
            onStart={startDuel}
          />
        )}

        {step === 'duel' && <DuelBoard playerAName={playerAName} playerBName={playerBName} onRestart={() => setStep('landing')} />}
      </div>
    </main>
  );
}
