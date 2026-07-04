"use client";

import { useState } from 'react';
import { NicknameScreen } from '@/components/game/NicknameScreen';
import { DuelBoard } from '@/components/game/DuelBoard';

export default function GamePage() {
  const [playerAName, setPlayerAName] = useState('Jugador 1');
  const [playerBName, setPlayerBName] = useState('Jugador 2');
  const [started, setStarted] = useState(false);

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
            onStart={() => setStarted(true)}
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
