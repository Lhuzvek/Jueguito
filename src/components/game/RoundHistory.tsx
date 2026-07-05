'use client';

import type { CSSProperties } from 'react';
import { CARD_DEFINITIONS } from '@/data/cards';
import type { ElementId, RoundResolution } from '@/lib/game/types';
import { getLocalizedCardPresentation } from '@/lib/i18n/cardPresentation';
import { useI18n } from '@/lib/i18n/useI18n';
import type { TranslationKey } from '@/lib/i18n/dictionaries';

interface RoundHistoryProps {
  history: RoundResolution[];
  playerAName: string;
  playerBName: string;
  mobileOpen?: boolean;
  onClose?: () => void;
}

const elementBadge: Record<ElementId, { glyph: string; color: string }> = {
  Ember: { glyph: '△', color: '#fb6a2a' },
  Rill: { glyph: '≈', color: '#38bdf8' },
  Gale: { glyph: '〰', color: '#67e8f9' },
  Moss: { glyph: '◇', color: '#65d46e' },
  Crystal: { glyph: '✦', color: '#c4a7ff' },
  Shade: { glyph: '◐', color: '#e879f9' },
};

export function RoundHistory({ history, playerAName, playerBName, mobileOpen, onClose }: RoundHistoryProps) {
  const { language, t } = useI18n();
  const drawerMode = typeof mobileOpen === 'boolean';

  return (
    <>
      {drawerMode && mobileOpen && <button type="button" className="history-scrim xl:hidden" aria-label={t('history.close')} onClick={onClose} />}
      <aside className={`duel-history ${drawerMode ? 'duel-history--drawer' : ''} ${mobileOpen ? 'is-open' : ''}`} aria-label={t('history.title')}>
        <header className="duel-history__header">
          <div><span>{t('history.log')}</span><h2>{t('history.title')}</h2></div>
          <div className="duel-history__header-actions">
            <b>{history.length}</b>
            {drawerMode && <button type="button" onClick={onClose} aria-label={t('history.close')}>×</button>}
          </div>
        </header>

        <div className="duel-history__timeline">
          {history.length === 0 ? (
            <div className="duel-history__empty"><span>✦</span><p>{t('history.empty')}</p><small>{t('history.hint')}</small></div>
          ) : (
            [...history].reverse().map((round, index) => {
              const cardA = CARD_DEFINITIONS[round.playerAcardId];
              const cardB = CARD_DEFINITIONS[round.playerBcardId];
              const nameA = cardA ? getLocalizedCardPresentation(cardA, language).name : round.playerAcardId;
              const nameB = cardB ? getLocalizedCardPresentation(cardB, language).name : round.playerBcardId;
              const winner = round.result === 'tie' ? t('history.tie') : t('history.won', { name: round.result === 'playerA' ? playerAName : playerBName });
              const badgeA = elementBadge[round.playerAElement];
              const badgeB = elementBadge[round.playerBElement];
              return (
                <details
                  key={`${round.roundNumber}-${round.playerAcardId}-${round.playerBcardId}`}
                  className={`history-event ${index === 0 ? 'is-latest' : ''}`}
                  onMouseEnter={(event) => { event.currentTarget.open = true; }}
                  onMouseLeave={(event) => { event.currentTarget.open = false; }}
                >
                  <summary>
                    <span className="history-event__node" />
                    <span className="history-event__round">{t('history.round', { number: round.roundNumber })}</span>
                    <strong>{winner}</strong>
                    <span className="history-event__elements">
                      <i style={{ '--history-element': badgeA.color } as CSSProperties}>{badgeA.glyph}</i>
                      <b>{round.playerAValueCombate}</b><em>:</em><b>{round.playerBValueCombate}</b>
                      <i style={{ '--history-element': badgeB.color } as CSSProperties}>{badgeB.glyph}</i>
                    </span>
                  </summary>
                  <div className="history-event__detail">
                    <div><span>{playerAName}</span><strong>{nameA}</strong><small>{round.playerAPower} {round.playerABonus >= 0 ? '+' : '−'} {Math.abs(round.playerABonus)}</small></div>
                    <span className="history-event__versus">{t('common.vs')}</span>
                    <div><span>{playerBName}</span><strong>{nameB}</strong><small>{round.playerBPower} {round.playerBBonus >= 0 ? '+' : '−'} {Math.abs(round.playerBBonus)}</small></div>
                    <p>{t('history.effect', { effect: t(`card.effect.${round.effectApplied}` as TranslationKey) })}</p>
                    <p>{t('history.damageSummary', { a: round.damageToPlayerA, b: round.damageToPlayerB })}</p>
                  </div>
                </details>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
