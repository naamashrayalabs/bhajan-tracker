import React from 'react';

export const MAALA_BEAD_COUNT = 108;
const VIEWBOX_SIZE = 320;
const CENTER = VIEWBOX_SIZE / 2;
const RING_RADIUS = 136;
const BEAD_RX = 3.15;
const BEAD_RY = 5.7;
const BEAD_STROKE_WIDTH = 0.9;
const SUMERU_GAP_SLOTS = 2.4;
const TOTAL_SLOTS = MAALA_BEAD_COUNT + SUMERU_GAP_SLOTS;
const STEP_ANGLE = (2 * Math.PI) / TOTAL_SLOTS;
const START_OFFSET_ANGLE = ((SUMERU_GAP_SLOTS + 1) / 2) * STEP_ANGLE;

interface BeadPoint {
  index: number;
  cx: number;
  cy: number;
  rotateDeg: number;
}

const MAALA_BEAD_COORDINATES: readonly BeadPoint[] = Array.from(
  { length: MAALA_BEAD_COUNT },
  (_, index) => {
    // Reserve 2.4 bead slots at 12 o'clock (-90deg) for the Sumeru; bead 1 starts clockwise to its right
    const angle = START_OFFSET_ANGLE + index * STEP_ANGLE;
    const angleDeg = (angle * 180) / Math.PI - 90;
    return {
      index,
      cx: Number((CENTER + RING_RADIUS * Math.sin(angle)).toFixed(3)),
      cy: Number((CENTER - RING_RADIUS * Math.cos(angle)).toFixed(3)),
      rotateDeg: Number((angleDeg + 90).toFixed(2)),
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
      {/* Non-counting Sumeru marker at 12 o'clock (-90deg): vertical teardrop bead + minimal flat top knot */}
      <g
        aria-hidden="true"
        style={{
          fill: 'var(--bead-sumeru)',
          stroke: 'var(--bead-sumeru-stroke)',
        }}
      >
        <path
          d={`M ${CENTER - 2.5} 12.6 L ${CENTER} 8.0 L ${CENTER + 2.5} 12.6 Z`}
          strokeWidth={0.95}
          strokeLinejoin="round"
        />
        <rect
          x={CENTER - 2.9}
          y={13.0}
          width={5.8}
          height={2.1}
          rx={1.05}
          strokeWidth={0.9}
        />
        <path
          d={`M ${CENTER} 15.8 C ${CENTER + 5.2} 19.4, ${CENTER + 6.0} 26.2, ${CENTER} 31.2 C ${CENTER - 6.0} 26.2, ${CENTER - 5.2} 19.4, ${CENTER} 15.8 Z`}
          strokeWidth={1.15}
          strokeLinejoin="round"
        />
      </g>

      {MAALA_BEAD_COORDINATES.map((bead) => {
        const isLit = bead.index < safeLitCount;
        return (
          <ellipse
            key={bead.index}
            cx={bead.cx}
            cy={bead.cy}
            rx={BEAD_RX}
            ry={BEAD_RY}
            transform={`rotate(${bead.rotateDeg} ${bead.cx} ${bead.cy})`}
            strokeWidth={BEAD_STROKE_WIDTH}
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
