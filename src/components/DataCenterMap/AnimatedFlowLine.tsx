import React from 'react';
import { DepthLevel, FlowCategory } from '../../types/infra';
import { FAULT_COLOR, FLOW_THEME } from '../../utils/domainColors';

export interface BoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function getPortPoint(
  rect: BoxRect,
  other: BoxRect,
  forcedSide?: 'left' | 'right' | 'top' | 'bottom'
): { x: number; y: number; side: 'left' | 'right' | 'top' | 'bottom' } {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const ox = other.x + other.w / 2;
  const oy = other.y + other.h / 2;

  let side = forcedSide;
  if (!side) {
    const dx = ox - cx;
    const dy = oy - cy;
    if (Math.abs(dx) > Math.abs(dy)) {
      side = dx >= 0 ? 'right' : 'left';
    } else {
      side = dy >= 0 ? 'bottom' : 'top';
    }
  }

  switch (side) {
    case 'left':
      return { x: rect.x, y: cy, side };
    case 'right':
      return { x: rect.x + rect.w, y: cy, side };
    case 'top':
      return { x: cx, y: rect.y, side };
    case 'bottom':
      return { x: cx, y: rect.y + rect.h, side };
  }
}

export function computeBezierPath(
  from: BoxRect,
  to: BoxRect,
  fromSide?: 'left' | 'right' | 'top' | 'bottom',
  toSide?: 'left' | 'right' | 'top' | 'bottom',
  curveOffset = 0
): { d: string; labelX: number; labelY: number } {
  const p1 = getPortPoint(from, to, fromSide);
  const p2 = getPortPoint(to, from, toSide);

  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const dist = Math.hypot(dx, dy) || 1;
  const pull = Math.min(140, Math.max(48, dist * 0.42));

  const dirVec = (s: 'left' | 'right' | 'top' | 'bottom') => {
    switch (s) {
      case 'left':
        return { vx: -1, vy: 0 };
      case 'right':
        return { vx: 1, vy: 0 };
      case 'top':
        return { vx: 0, vy: -1 };
      case 'bottom':
        return { vx: 0, vy: 1 };
    }
  };

  const v1 = dirVec(p1.side);
  const v2 = dirVec(p2.side);

  // Perpendicular normal for manual spacing
  const nx = -dy / dist;
  const ny = dx / dist;

  const c1x = p1.x + v1.vx * pull + nx * curveOffset;
  const c1y = p1.y + v1.vy * pull + ny * curveOffset;
  const c2x = p2.x + v2.vx * pull + nx * curveOffset;
  const c2y = p2.y + v2.vy * pull + ny * curveOffset;

  const d = `M ${p1.x} ${p1.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`;
  // Cubic midpoint t=0.5
  const labelX = 0.125 * p1.x + 0.375 * c1x + 0.375 * c2x + 0.125 * p2.x;
  const labelY = 0.125 * p1.y + 0.375 * c1y + 0.375 * c2y + 0.125 * p2.y;

  return { d, labelX, labelY };
}

interface AnimatedFlowLineProps {
  id: string;
  from: BoxRect;
  to: BoxRect;
  fromSide?: 'left' | 'right' | 'top' | 'bottom';
  toSide?: 'left' | 'right' | 'top' | 'bottom';
  curveOffset?: number;
  flowCategory: FlowCategory;
  label: string;
  depth: DepthLevel;
  bidirectional?: boolean;
  isDown?: boolean;
  isHovered?: boolean;
  isDimmed?: boolean;
  onHover?: (hovered: boolean) => void;
  onClick?: () => void;
}

export const AnimatedFlowLine: React.FC<AnimatedFlowLineProps> = ({
  id,
  from,
  to,
  fromSide,
  toSide,
  curveOffset = 0,
  flowCategory,
  label,
  depth,
  bidirectional = false,
  isDown = false,
  isHovered = false,
  isDimmed = false,
  onHover,
  onClick,
}) => {
  const { d, labelX, labelY } = computeBezierPath(from, to, fromSide, toSide, curveOffset);
  const strokeColor = isDown ? FAULT_COLOR : FLOW_THEME[flowCategory].hex;
  const pillText = isDown ? `LINK DOWN · ${label.split('·')[0].trim()}` : label;
  const pillWidth = Math.min(208, Math.max(96, pillText.length * 6.2 + 18));

  return (
    <g
      key={id}
      style={{ opacity: isDimmed ? 0.16 : 1 }}
      className="transition-opacity duration-200"
    >
      {/* Glow Underlay */}
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={isHovered || isDown ? 8 : 5}
        strokeOpacity={isDown ? 0.28 : isHovered ? 0.24 : 0.12}
        strokeLinecap="round"
      />

      {/* Base Conduit */}
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={isHovered ? 3 : 2.2}
        strokeDasharray={isDown ? '7 6' : undefined}
        strokeLinecap="round"
      />

      {/* Animated Traffic Pulse (Hidden when Link Down) */}
      {!isDown && !isDimmed && (
        <>
          <circle r={isHovered ? 4.5 : 3.4} fill={strokeColor}>
            <animateMotion dur={depth === 1 ? '2.4s' : '2.1s'} repeatCount="indefinite" path={d} />
          </circle>
          {bidirectional && (
            <circle r={isHovered ? 3.8 : 2.8} fill="#f8fafc" fillOpacity={0.85}>
              <animateMotion
                dur="2.5s"
                begin="-1.1s"
                keyPoints="1;0"
                keyTimes="0;1"
                calcMode="linear"
                repeatCount="indefinite"
                path={d}
              />
            </circle>
          )}
        </>
      )}

      {/* Interactive Click Hitbox (Simulates Link Down on click) */}
      {onClick && (
        <path
          d={d}
          fill="none"
          stroke="transparent"
          strokeWidth={18}
          className="pointer-events-auto cursor-pointer"
          onMouseEnter={() => onHover?.(true)}
          onMouseLeave={() => onHover?.(false)}
          onClick={(e) => {
            e.stopPropagation();
            onClick();
          }}
        />
      )}

      {/* Label Pill (Always clear at Depth 1, on Hover/Down at Depth 2/3) */}
      {(depth === 1 || isHovered || isDown) && (
        <g
          transform={`translate(${labelX}, ${labelY})`}
          className={onClick ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'}
          onMouseEnter={() => onHover?.(true)}
          onMouseLeave={() => onHover?.(false)}
          onClick={(e) => {
            if (!onClick) return;
            e.stopPropagation();
            onClick();
          }}
        >
          <rect
            x={-pillWidth / 2}
            y={-11}
            width={pillWidth}
            height={22}
            rx={6}
            fill="rgba(11, 15, 25, 0.94)"
            stroke={strokeColor}
            strokeWidth={isDown || isHovered ? 1.4 : 0.9}
          />
          <text
            x={0}
            y={3.5}
            textAnchor="middle"
            fill={isDown ? '#fca5a5' : '#e2e8f0'}
            fontSize={9.5}
            fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
            fontWeight={600}
          >
            {pillText}
          </text>
        </g>
      )}
    </g>
  );
};
