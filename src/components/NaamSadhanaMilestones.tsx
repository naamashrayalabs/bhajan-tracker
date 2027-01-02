import React, { useMemo } from 'react';
import { CheckCircle2, Flame, Lock } from 'lucide-react';
import { PracticeKind } from '../types';
import { formatNumber } from '../sadhana';
import { useLocalizedStrings } from '../strings';

interface NaamSadhanaMilestonesProps {
  naamDays: number;
  mantraDays: number;
  activePractice?: PracticeKind;
}

interface MilestoneTierDef {
  days: number;
  naamTitle: string;
  mantraTitle: string;
  naamDesc: string;
  mantraDesc: string;
}

const NAAM_SADHANA_TIERS: readonly MilestoneTierDef[] = [
  {
    days: 1,
    naamTitle: 'Shubh Aarambh',
    mantraTitle: 'Shubh Aarambh',
    naamDesc: 'A beautiful beginning',
    mantraDesc: 'A beautiful beginning',
  },
  {
    days: 7,
    naamTitle: 'Naam Premi',
    mantraTitle: 'Mantra Premi',
    naamDesc: 'One who cherishes the Divine Name',
    mantraDesc: 'One who cherishes the Divine Mantra',
  },
  {
    days: 15,
    naamTitle: 'Naam Abhyasi',
    mantraTitle: 'Mantra Abhyasi',
    naamDesc: 'One developing a regular practice',
    mantraDesc: 'One developing a regular practice',
  },
  {
    days: 30,
    naamTitle: 'Naam Nishth',
    mantraTitle: 'Mantra Nishth',
    naamDesc: 'Dedicated to the practice of Naam',
    mantraDesc: 'Dedicated to the practice of Mantra',
  },
  {
    days: 60,
    naamTitle: 'Naam Sadhak',
    mantraTitle: 'Mantra Sadhak',
    naamDesc: 'A practitioner of Naam Sadhana',
    mantraDesc: 'A practitioner of Mantra Sadhana',
  },
  {
    days: 100,
    naamTitle: 'Naam Anuragi',
    mantraTitle: 'Mantra Anuragi',
    naamDesc: 'One growing in affection for Naam',
    mantraDesc: 'One growing in affection for Mantra',
  },
  {
    days: 200,
    naamTitle: 'Dridh Sadhak',
    mantraTitle: 'Dridh Sadhak',
    naamDesc: "Firm in one's practice",
    mantraDesc: "Firm in one's practice",
  },
  {
    days: 365,
    naamTitle: 'Nitya Abhyasi',
    mantraTitle: 'Nitya Abhyasi',
    naamDesc: 'One who practises regularly',
    mantraDesc: 'One who practises regularly',
  },
  {
    days: 500,
    naamTitle: 'Naam Sevak',
    mantraTitle: 'Mantra Sevak',
    naamDesc: 'One devoted to the service of Naam',
    mantraDesc: 'One devoted to the service of Mantra',
  },
  {
    days: 1000,
    naamTitle: 'Akhand Abhyasi',
    mantraTitle: 'Akhand Abhyasi',
    naamDesc: 'One whose practice has endured',
    mantraDesc: 'One whose practice has endured',
  },
];

function LotusBadgeIcon({ size = 14, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 5C14 7.8 14.5 11 12 15C9.5 11 10 7.8 12 5Z" />
      <path d="M12 15C8.8 13.7 6.4 11.2 6.2 8C8.8 8.5 10.8 10.4 12 15Z" />
      <path d="M12 15C15.2 13.7 17.6 11.2 17.8 8C15.2 8.5 13.2 10.4 12 15Z" />
      <path d="M5 14.3C7.4 13.9 9.8 14.7 12 16.8C9.4 17.6 6.6 16.7 5 14.3Z" />
      <path d="M19 14.3C16.6 13.9 14.2 14.7 12 16.8C14.6 17.6 17.4 16.7 19 14.3Z" />
      <path d="M8 19H16" />
    </svg>
  );
}

function NaamMilestoneIcon({
  days,
  className = '',
}: {
  days: number;
  className?: string;
}) {
  const shared = {
    viewBox: '0 0 32 32',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.45,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className: `w-[22px] h-[22px] @[340px]:w-[30px] @[340px]:h-[30px] ${className}`,
    'aria-hidden': true as const,
  };

  if (days === 1) {
    // 1d: Seedling / sprout pot
    return (
      <svg {...shared}>
        <path d="M16 17V10" />
        <path d="M16 13C12 13 9.5 10.8 9.5 7.5C13 7.5 15.5 9.6 16 13Z" fill="var(--secondary)" fillOpacity="0.35" />
        <path d="M16 11C20 11 22.5 8.8 22.5 5.5C19 5.5 16.5 7.6 16 11Z" fill="var(--secondary)" fillOpacity="0.35" />
        <rect x="9.5" y="17" width="13" height="2.6" rx="1" />
        <path d="M11 19.6L12 26H20L21 19.6" fill="var(--secondary)" fillOpacity="0.22" />
      </svg>
    );
  }
  if (days === 7) {
    // 7d: Prayer hands (Anjali mudra) on lotus petals
    return (
      <svg {...shared}>
        <path d="M16 6.5L13.2 17.5L16 19.8L18.8 17.5L16 6.5Z" fill="var(--secondary)" fillOpacity="0.28" />
        <path d="M13.2 17.5L10.5 22.5H21.5L18.8 17.5" />
        <path d="M7.5 20.5C9.8 20.2 12 21.4 13.5 23.5C10.5 24 8.2 22.8 7.5 20.5Z" fill="var(--secondary)" fillOpacity="0.38" />
        <path d="M24.5 20.5C22.2 20.2 20 21.4 18.5 23.5C21.5 24 23.8 22.8 24.5 20.5Z" fill="var(--secondary)" fillOpacity="0.38" />
        <path d="M10 25.5H22" />
      </svg>
    );
  }
  if (days === 15) {
    // 15d: Japa mala bag/beads with lotus
    return (
      <svg {...shared}>
        <circle cx="16" cy="7.5" r="1.2" />
        <circle cx="19.5" cy="9" r="1.2" />
        <circle cx="21" cy="12.5" r="1.2" />
        <path d="M12 10.5C10.5 12.8 9.8 16 10.5 18.5C11.3 20.5 14 21 15.5 19.8C17 18.5 16.5 14 14.5 11.2" fill="var(--secondary)" fillOpacity="0.32" />
        <path d="M17.5 25.5C14 24.5 11.5 22 11.5 19C14.2 19 16.5 21 17.5 25.5Z" fill="var(--secondary)" fillOpacity="0.4" />
        <path d="M17.5 25.5C21 24.5 23.5 22 23.5 19C20.8 19 18.5 21 17.5 25.5Z" fill="var(--secondary)" fillOpacity="0.4" />
        <path d="M17.5 25.5C15.8 22.5 15.8 19 17.5 16.8C19.2 19 19.2 22.5 17.5 25.5Z" fill="var(--secondary)" fillOpacity="0.55" />
      </svg>
    );
  }
  if (days === 30) {
    // 30d: Meditating sadhak/yogi
    return (
      <svg {...shared}>
        <circle cx="16" cy="9" r="3" fill="var(--secondary)" fillOpacity="0.25" />
        <path d="M12 14.5C10.5 15.8 9.5 18.2 10 20.5H22C22.5 18.2 21.5 15.8 20 14.5C18.8 13.5 13.2 13.5 12 14.5Z" fill="var(--secondary)" fillOpacity="0.25" />
        <path d="M9.5 23.2C9.5 21.4 12.2 20.5 16 21.5C19.8 20.5 22.5 21.4 22.5 23.2C22.5 24.8 19.2 25.4 16 24.6C12.8 25.4 9.5 24.8 9.5 23.2Z" fill="var(--secondary)" fillOpacity="0.35" />
      </svg>
    );
  }
  if (days === 60) {
    // 60d: Sacred Tilak with radiating rays
    return (
      <svg {...shared}>
        <path d="M14 9.5V20.5L16 23L18 20.5V9.5" fill="var(--secondary)" fillOpacity="0.28" />
        <path d="M16 5V7M9.5 7.5L11 9M22.5 7.5L21 9M7 14H9.2M22.8 14H25M9.5 20.5L11 19M22.5 20.5L21 19" />
      </svg>
    );
  }
  if (days === 100) {
    // 100d: Glowing devotional heart with sparkles
    return (
      <svg {...shared}>
        <path
          d="M16 23.5C16 23.5 8.5 18.8 8.5 13.2C8.5 10.6 10.5 8.8 12.8 8.8C14.3 8.8 15.4 9.6 16 10.7C16.6 9.6 17.7 8.8 19.2 8.8C21.5 8.8 23.5 10.6 23.5 13.2C23.5 18.8 16 23.5 16 23.5Z"
          fill="var(--secondary)"
          fillOpacity="0.38"
        />
        <path d="M16 5V6.6M6.5 9.5L7.8 10.5M25.5 9.5L24.2 10.5M9.5 23.5L10.5 22.4M22.5 23.5L21.5 22.4" />
      </svg>
    );
  }
  if (days === 200) {
    // 200d: Steady flame atop mountain/pedestal
    return (
      <svg {...shared}>
        <path d="M8.5 24.5L16 15.5L23.5 24.5H8.5Z" fill="var(--secondary)" fillOpacity="0.28" />
        <path d="M12.5 24.5L16 19.5L19.5 24.5" />
        <path d="M16 6.5C17.8 9 18.5 11.2 16 13.5C13.5 11.2 14.2 9 16 6.5Z" fill="var(--secondary)" fillOpacity="0.45" />
      </svg>
    );
  }
  if (days === 365) {
    // 365d: Radiant sun wheel / lotus halo
    return (
      <svg {...shared}>
        <circle cx="16" cy="16" r="4.2" fill="var(--secondary)" fillOpacity="0.38" />
        <circle cx="16" cy="16" r="8.5" />
        <path d="M16 4.5V7.5M16 24.5V27.5M4.5 16H7.5M24.5 16H27.5M8 8L10.2 10.2M21.8 21.8L24 24M24 8L21.8 10.2M10.2 21.8L8 24" />
      </svg>
    );
  }
  if (days === 500) {
    // 500d: Devotional offering / lotus lamp (diya)
    return (
      <svg {...shared}>
        <path d="M16 7.5C17.8 10 18.2 12.2 16 14.2C13.8 12.2 14.2 10 16 7.5Z" fill="var(--secondary)" fillOpacity="0.45" />
        <path d="M8.5 16.5H23.5C22.5 20.8 19.5 23 16 23C12.5 23 9.5 20.8 8.5 16.5Z" fill="var(--secondary)" fillOpacity="0.32" />
        <path d="M12.5 25.5H19.5" />
      </svg>
    );
  }
  // 1000d: Akhand sacred eternal lamp/flame
  return (
    <svg {...shared}>
      <path d="M16 5.5C18.5 8.8 19 11.8 16 14.5C13 11.8 13.5 8.8 16 5.5Z" fill="var(--secondary)" fillOpacity="0.5" />
      <path d="M10.5 16.5H21.5L19.5 21H12.5L10.5 16.5Z" fill="var(--secondary)" fillOpacity="0.3" />
      <path d="M16 21V25.5M11.5 25.5H20.5" />
      <path d="M8 9.5L9.5 10.5M24 9.5L22.5 10.5" />
    </svg>
  );
}

export function NaamSadhanaMilestones({
  naamDays,
  mantraDays,
  activePractice = 'naam',
}: NaamSadhanaMilestonesProps) {
  const { strings } = useLocalizedStrings();
  const copy = strings.insights.sadhanaMilestones;
  const practiceDays = activePractice === 'mantra' ? mantraDays : naamDays;

  const cards = useMemo(() => {
    let foundNext = false;
    return NAAM_SADHANA_TIERS.map((tier, idx) => {
      const tierCopy =
        copy.tiers[tier.days as keyof typeof copy.tiers];
      const title =
        activePractice === 'mantra'
          ? (tierCopy?.mantraTitle ?? tier.mantraTitle)
          : (tierCopy?.naamTitle ?? tier.naamTitle);
      const desc =
        activePractice === 'mantra'
          ? (tierCopy?.mantraDesc ?? tier.mantraDesc)
          : (tierCopy?.naamDesc ?? tier.naamDesc);

      if (practiceDays >= tier.days) {
        return {
          ...tier,
          title,
          desc,
          status: 'reached' as const,
          remainingDays: 0,
          progressPercent: 100,
        };
      }

      if (!foundNext) {
        foundNext = true;
        const prevDays = idx > 0 ? NAAM_SADHANA_TIERS[idx - 1].days : 0;
        const span = Math.max(1, tier.days - prevDays);
        const fraction = Math.max(0, Math.min(1, (practiceDays - prevDays) / span));
        return {
          ...tier,
          title,
          desc,
          status: 'next' as const,
          remainingDays: tier.days - practiceDays,
          progressPercent: Math.round(fraction * 100),
        };
      }

      return {
        ...tier,
        title,
        desc,
        status: 'ahead' as const,
        remainingDays: tier.days - practiceDays,
        progressPercent: 0,
      };
    });
  }, [activePractice, practiceDays, copy]);

  return (
    <section aria-labelledby="naam-sadhana-milestones-heading" className="flex flex-col gap-3">
      <div>
        <h2
          id="naam-sadhana-milestones-heading"
          className="text-xs font-semibold uppercase tracking-wide text-text-muted"
        >
          {copy.heading}
        </h2>
        <p className="text-sm text-text-muted mt-1">{copy.subtitle}</p>
      </div>

      {/* 2-Column Badge Grid */}
      <div className="grid grid-cols-2 gap-2.5 @[340px]:gap-3">
        {cards.map((m) => {
          const dayUnit = m.days === 1 ? copy.daySingular : copy.dayPlural;
          const isReached = m.status === 'reached';
          const isNext = m.status === 'next';

          return (
            <div
              key={m.days}
              className={`rounded-3xl border p-2.5 @[340px]:p-3.5 min-w-0 flex flex-col justify-between gap-2.5 relative overflow-hidden transition-colors ${
                isReached
                  ? 'border-secondary/45 bg-secondary/15'
                  : isNext
                    ? 'border-secondary bg-surface shadow-card ring-1 ring-secondary/35'
                    : 'border-border-subtle bg-surface/65 opacity-80'
              }`}
            >
              {isNext && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-secondary/5"
                />
              )}

              {/* Top Row: Day Count + Inline Devotional Icon */}
              <div className="flex items-start justify-between gap-1 @[340px]:gap-2 relative z-10 min-w-0">
                <div className="flex items-baseline gap-0.5 @[340px]:gap-1 min-w-0 pt-0.5">
                  <span
                    className={`text-[15px] @[340px]:text-xl font-bold tracking-tight tabular-nums leading-none ${
                      isReached || isNext ? 'text-foreground' : 'text-text-muted'
                    }`}
                  >
                    {formatNumber(m.days)}
                  </span>
                  <span className="text-[8px] @[340px]:text-[9px] font-semibold tracking-wider text-text-muted">
                    {dayUnit}
                  </span>
                </div>

                <NaamMilestoneIcon
                  days={m.days}
                  className={`shrink-0 ${
                    isReached || isNext ? 'text-accent-text' : 'text-text-muted/80'
                  }`}
                />
              </div>

              {/* Middle: Title & Description */}
              <div className="flex flex-col gap-1 relative z-10 min-w-0">
                <span
                  className={`text-xs @[340px]:text-sm font-semibold tracking-tight leading-tight min-w-0 ${
                    isReached || isNext ? 'text-foreground' : 'text-text-muted'
                  }`}
                >
                  {m.title}
                </span>
                <p className="text-[11px] leading-snug text-text-muted">
                  {m.desc}
                </p>
              </div>

              {/* Active Mini Progress Bar */}
              {isNext && (
                <div
                  className="h-1.5 w-full rounded-full bg-progress-track relative z-10"
                  role="progressbar"
                  aria-valuenow={m.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${m.title} (${m.progressPercent}%)`}
                >
                  <div
                    className="h-full rounded-full bg-secondary transition-all duration-500 motion-reduce:transition-none"
                    style={{ width: `${m.progressPercent}%` }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-secondary ring-2 ring-surface"
                    style={{
                      left: `clamp(5px, ${m.progressPercent}%, calc(100% - 5px))`,
                    }}
                  />
                </div>
              )}

              {/* Bottom Status Pill */}
              <div
                className={`pt-2 border-t flex items-center relative z-10 ${
                  isReached ? 'border-secondary/25' : 'border-divider/60'
                }`}
              >
                {isReached ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface text-foreground text-[10px] font-semibold">
                    <CheckCircle2 size={11} className="text-accent-text shrink-0" />
                    <span>{copy.achieved}</span>
                  </span>
                ) : isNext ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-brahma-pill-bg text-accent-text text-[10px] font-semibold tabular-nums">
                    <Flame size={11} className="shrink-0" />
                    <span>
                      {strings.insights.milestoneToGo(
                        formatNumber(m.remainingDays)
                      )}
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-muted text-text-muted text-[10px] font-medium">
                    <Lock size={10} className="shrink-0" />
                    <span>{copy.locked}</span>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
