import type { CardDefinition, ElementId } from '@/lib/game/types';
import { useI18n } from '@/lib/i18n/useI18n';
import type { TranslationKey } from '@/lib/i18n/dictionaries';

interface GameCardProps {
  card: CardDefinition;
  onSelect?: (cardId: string) => void;
  disabled?: boolean;
  selected?: boolean;
  size?: 'hand' | 'battlefield';
}

const elementTheme: Record<ElementId, { border: string; wash: string; badge: string; glyph: string }> = {
  Ember: { border: 'border-orange-400/50', wash: 'from-orange-500/20', badge: 'bg-orange-400/15 text-orange-100', glyph: '△' },
  Rill: { border: 'border-sky-400/50', wash: 'from-sky-500/20', badge: 'bg-sky-400/15 text-sky-100', glyph: '≈' },
  Gale: { border: 'border-cyan-300/50', wash: 'from-cyan-400/20', badge: 'bg-cyan-300/15 text-cyan-100', glyph: '〰' },
  Moss: { border: 'border-emerald-400/50', wash: 'from-emerald-500/20', badge: 'bg-emerald-400/15 text-emerald-100', glyph: '◇' },
  Crystal: { border: 'border-violet-300/50', wash: 'from-violet-400/20', badge: 'bg-violet-300/15 text-violet-100', glyph: '✦' },
  Shade: { border: 'border-fuchsia-400/50', wash: 'from-fuchsia-500/20', badge: 'bg-fuchsia-400/15 text-fuchsia-100', glyph: '◐' },
};

export function GameCard({ card, onSelect, disabled = false, selected = false, size = 'hand' }: GameCardProps) {
  const { t } = useI18n();
  const theme = elementTheme[card.element];
  const isBattlefield = size === 'battlefield';
  const sizeClass = isBattlefield ? 'h-[12.5rem] w-[8.5rem] sm:h-[13.5rem] sm:w-[9rem]' : 'h-[10.25rem] w-[7rem] sm:h-[11rem] sm:w-[7.5rem]';
  const cardClass = `${sizeClass} group relative flex shrink-0 flex-col overflow-hidden rounded-[1rem] border-2 ${theme.border} bg-slate-950 p-2.5 text-left shadow-xl shadow-black/30 transition duration-200 ${
    selected ? '-translate-y-2 ring-4 ring-cyan-300/20' : ''
  } ${onSelect && !disabled ? 'cursor-pointer hover:-translate-y-2 hover:shadow-2xl focus-visible:-translate-y-2' : ''} ${disabled ? 'cursor-not-allowed opacity-55' : ''}`;

  const content = (
    <>
      <div className={`absolute inset-0 bg-gradient-to-b ${theme.wash} via-transparent to-transparent`} />
      <div className="relative flex items-start justify-between gap-2">
        <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider ${theme.badge}`}>{card.element}</span>
        <span className="grid h-7 w-7 place-items-center rounded-full border border-white/10 bg-slate-950/70 text-sm text-white">{theme.glyph}</span>
      </div>
      <div className="relative mt-2 grid flex-1 place-items-center rounded-lg border border-white/[0.06] bg-black/10">
        <div className="text-center">
          <div className={`${isBattlefield ? 'text-3xl' : 'text-2xl'} font-black text-white/90`}>{card.power}</div>
          <div className="text-[7px] font-bold uppercase tracking-[0.18em] text-slate-500">{t('card.power')}</div>
        </div>
      </div>
      <div className="relative mt-2">
        <div className="truncate text-xs font-bold text-white">{card.name}</div>
        <div className="mt-0.5 flex items-center justify-between gap-1 text-[8px] text-slate-500">
          <span>{t(`card.type.${card.type}` as TranslationKey)}</span>
          <span>{t(`card.rarity.${card.rarity}` as TranslationKey)}</span>
        </div>
        <div className="mt-1.5 truncate rounded-md bg-white/[0.05] px-1.5 py-1 text-[8px] leading-tight text-slate-300" title={t(`card.effect.${card.effect}` as TranslationKey)}>{t(`card.effect.${card.effect}` as TranslationKey)}</div>
      </div>
    </>
  );

  if (onSelect) {
    return <button type="button" onClick={() => onSelect(card.id)} disabled={disabled} aria-label={t('card.choose', { name: card.name })} aria-pressed={selected} className={cardClass}>{content}</button>;
  }

  return <div className={cardClass}>{content}</div>;
}

export function CardBack({ label, compact = false }: { label?: string; compact?: boolean }) {
  const { t } = useI18n();

  return (
    <div className={`${compact ? 'h-[10.25rem] w-[7rem]' : 'h-[12.5rem] w-[8.5rem] sm:h-[13.5rem] sm:w-[9rem]'} card-back-enter relative grid shrink-0 place-items-center overflow-hidden rounded-[1rem] border-2 border-cyan-300/30 bg-slate-950 p-2.5 shadow-2xl shadow-cyan-950/40`}>
      <div className="absolute inset-2 rounded-2xl border border-cyan-300/15 bg-[repeating-linear-gradient(135deg,rgba(34,211,238,0.06)_0,rgba(34,211,238,0.06)_8px,transparent_8px,transparent_16px)]" />
      <div className="relative text-center">
        <div className="mx-auto grid h-11 w-11 place-items-center rounded-full border border-cyan-200/20 bg-cyan-300/10 text-xl text-cyan-100">✦</div>
        <div className="mt-3 text-[8px] font-bold uppercase tracking-[0.18em] text-cyan-200">{label ?? t('battlefield.preparedCard')}</div>
      </div>
    </div>
  );
}
