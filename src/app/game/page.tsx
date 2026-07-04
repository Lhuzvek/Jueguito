"use client";

import { useState } from 'react';
import { NicknameScreen } from '@/components/game/NicknameScreen';
import { DuelBoard } from '@/components/game/DuelBoard';
import { useI18n } from '@/lib/i18n/useI18n';

export default function GamePage() {
  const { t } = useI18n();
  const [playerAName, setPlayerAName] = useState('');
  const [playerBName, setPlayerBName] = useState('');
  const [started, setStarted] = useState(false);

  function startDuel() {
    if (!playerAName.trim()) setPlayerAName(t('nickname.player1'));
    if (!playerBName.trim()) setPlayerBName(t('nickname.player2'));
    setStarted(true);
  }

  if (!started) {
    return (
      <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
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
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <DuelBoard playerAName={playerAName} playerBName={playerBName} onRestart={() => setStarted(false)} />
      </div>
    </main>
  );
}
