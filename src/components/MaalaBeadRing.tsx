import React from 'react';

export const MAALA_BEAD_COUNT = 108;
const VIEWBOX_SIZE = 300;
const CENTER = VIEWBOX_SIZE / 2;
const RING_RADIUS = 136;
const BEAD_RADIUS = 2.6;

interface BeadPoint {
  index: number;
  cx: number;
  cy: number;
}

const MAALA_BEAD_COORDINATES: readonly BeadPoint[] = Array.from(
  { length: MAALA_BEAD_COUNT },
  (_, index) => {
    // Index 0 starts at 12 o'clock (0 rad from -Y axis) and progresses clockwise
    const angle = (index * 2 * Math.PI) / MAALA_BEAD_COUNT;
    return {
      index,
      cx: Number((CENTER + RING_RADIUS * Math.sin(angle)).toFixed(3)),
      cy: Number((CENTER - RING_RADIUS * Math.cos(angle)).toFixed(3)),
    };
  }
);

interface MaalaBeadRingProps {
  litCount: number;
}

export const MaalaBeadRing = React.memo(function MaalaBeadRing({
  litCount,
}: MaalaBeadRingProps) {
  const safeLitCount = Math.max(0, Math.min(MAALA_BEAD_COUNT, litCount));

  return (
    <svg
      viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full select-none"
    >
      {MAALA_BEAD_COORDINATES.map((bead) => {
        const isLit = bead.index < safeLitCount;
        return (
          <circle
            key={bead.index}
            cx={bead.cx}
            cy={bead.cy}
            r={BEAD_RADIUS}
            strokeWidth={0.9}
            style={{
              fill: isLit ? 'var(--progress-fill)' : 'var(--surface)',
              stroke: isLit ? 'var(--accent-text)' : 'var(--border-tactile)',
            }}
            className="transition-[fill,stroke,opacity] duration-150 ease-out motion-reduce:transition-none"
          />
        );
      })}
    </svg>
  );
});
