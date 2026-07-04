import { useI18n } from '@/lib/i18n/useI18n';

interface TurnStatusProps {
  round: number;
  status: 'choose' | 'waiting' | 'opponentReady' | 'resolving';
}

export function TurnStatus({ round, status }: TurnStatusProps) {
  const { t } = useI18n();
  return (
    <div className={`turn-orb turn-orb--${status}`} role="status" aria-live="polite">
      <div className="turn-orb__ring" />
      <div className="turn-orb__core">
        <span>{t(`turn.${status}`)}</span>
        <strong>{round}</strong>
        <small>{t('duel.round')}</small>
      </div>
    </div>
  );
}
