import { memo } from 'react';
import { BLOCK_COLORS } from '../puzzle/shapes';
import { BlockColor } from '../puzzle/types';

export interface WhiteOutlineEdges {
  top?: boolean;
  right?: boolean;
  bottom?: boolean;
  left?: boolean;
}

interface BlockCellProps {
  color: BlockColor | null;
  ghostColor?: BlockColor | null;
  willClearHighlight?: boolean;
  clearing?: boolean;
  compact?: boolean;
  whiteOutline?: WhiteOutlineEdges | null;
  starburst?: boolean;
  sizeClass?: string;
}

// Luminous faceted 3D jewel blocks with 45-degree mitered bevels & glossy crystal shine
interface JewelStyle {
  faceBg: string;
  topBevel: string;
  leftBevel: string;
  rightBevel: string;
  bottomBevel: string;
  outerGlow: string;
}

const JEWEL_STYLES: Record<BlockColor, JewelStyle> = {
  cyan: {
    faceBg: 'linear-gradient(145deg, #9CF5FF 0%, #1EDBFF 42%, #00AEEF 100%)',
    topBevel: '#D6FBFF',
    leftBevel: '#67E8FF',
    rightBevel: '#008ED6',
    bottomBevel: '#005FA3',
    outerGlow: 'rgba(30, 219, 255, 0.42)',
  },
  amber: {
    faceBg: 'linear-gradient(145deg, #FFF799 0%, #FFD624 44%, #F5A300 100%)',
    topBevel: '#FFFCD6',
    leftBevel: '#FFE347',
    rightBevel: '#DF8900',
    bottomBevel: '#AD5C00',
    outerGlow: 'rgba(255, 214, 36, 0.48)',
  },
  emerald: {
    faceBg: 'linear-gradient(145deg, #B4FF99 0%, #3EE820 42%, #13B806 100%)',
    topBevel: '#E0FFD6',
    leftBevel: '#6AF244',
    rightBevel: '#0F9E06',
    bottomBevel: '#086B02',
    outerGlow: 'rgba(62, 232, 32, 0.42)',
  },
  rose: {
    faceBg: 'linear-gradient(145deg, #FF9991 0%, #FF3B30 44%, #D90F0A 100%)',
    topBevel: '#FFD1CC',
    leftBevel: '#FF5D52',
    rightBevel: '#C40C08',
    bottomBevel: '#8A0404',
    outerGlow: 'rgba(255, 59, 48, 0.45)',
  },
  blue: {
    faceBg: 'linear-gradient(145deg, #9ECEFF 0%, #3087FF 44%, #0E54DE 100%)',
    topBevel: '#D4E9FF',
    leftBevel: '#59A5FF',
    rightBevel: '#0D46C4',
    bottomBevel: '#062B8A',
    outerGlow: 'rgba(48, 135, 255, 0.42)',
  },
  orange: {
    faceBg: 'linear-gradient(145deg, #FFD194 0%, #FF8E1F 44%, #E65A00 100%)',
    topBevel: '#FFE8C4',
    leftBevel: '#FFA138',
    rightBevel: '#CC4800',
    bottomBevel: '#912D00',
    outerGlow: 'rgba(255, 142, 31, 0.45)',
  },
  violet: {
    faceBg: 'linear-gradient(145deg, #F0B8FF 0%, #C652FF 44%, #951CE6 100%)',
    topBevel: '#F8DEFF',
    leftBevel: '#D673FF',
    rightBevel: '#7D17C9',
    bottomBevel: '#520991',
    outerGlow: 'rgba(198, 82, 255, 0.45)',
  },
};

export const BlockCell = memo(function BlockCell({
  color,
  ghostColor = null,
  willClearHighlight = false,
  clearing = false,
  compact = false,
  whiteOutline = null,
  starburst = false,
  sizeClass = 'h-full w-full',
}: BlockCellProps) {
  if (clearing && color) {
    const c = BLOCK_COLORS[color];
    return (
      <div
        style={{
          background: `radial-gradient(circle, #ffffff 0%, ${c.glow} 42%, ${c.bg} 100%)`,
          border: '2px solid #ffffff',
          boxShadow: `0 0 14px rgba(${c.rgb}, 0.95)`,
        }}
        className={`${sizeClass} relative rounded-[5px] animate-bjj-clear`}
      >
        <span className="pointer-events-none absolute inset-[18%] rounded-[3px] bg-white/90" />
      </div>
    );
  }

  if (color) {
    const j = JEWEL_STYLES[color];
    const c = BLOCK_COLORS[color];
    const bevelPx = compact ? '2.5px' : '5px';

    return (
      <div
        style={{
          background: j.faceBg,
          borderStyle: 'solid',
          borderWidth: bevelPx,
          borderTopColor: j.topBevel,
          borderLeftColor: j.leftBevel,
          borderRightColor: j.rightBevel,
          borderBottomColor: j.bottomBevel,
          boxShadow: compact
            ? 'inset 0 1px 0 rgba(255,255,255,0.65)'
            : `inset 0 1px 0 rgba(255,255,255,0.8), inset 1px 0 0 rgba(255,255,255,0.45), 0 0 7px ${j.outerGlow}`,
        }}
        className={`${sizeClass} relative ${
          compact ? 'rounded-[3px]' : 'rounded-[4px]'
        } ${willClearHighlight ? 'ring-2 ring-white brightness-125' : ''}`}
      >
        {/* Crisp upper-left diagonal crystal reflection clipped to inner face */}
        <span
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.52) 0%, rgba(255,255,255,0.14) 44%, rgba(255,255,255,0) 48%)',
          }}
        />

        {/* Sparkling corner glint */}
        {!compact ? (
          <span className="pointer-events-none absolute top-[2px] left-[2px] h-[5px] w-[5px] rounded-full bg-white shadow-[0_0_4px_#fff] animate-jewel-glint" />
        ) : (
          <span className="pointer-events-none absolute top-[1px] left-[1px] h-[2.5px] w-[2.5px] rounded-full bg-white/90" />
        )}

        {/* Crisp white outer contour on exposed active piece edges */}
        {whiteOutline && (
          <span
            className={`pointer-events-none absolute z-10 rounded-[5px] ${
              compact ? '-inset-[4px]' : '-inset-[6.5px]'
            }`}
            style={{
              borderTop: whiteOutline.top ? '2.5px solid #ffffff' : undefined,
              borderRight: whiteOutline.right ? '2.5px solid #ffffff' : undefined,
              borderBottom: whiteOutline.bottom ? '2.5px solid #ffffff' : undefined,
              borderLeft: whiteOutline.left ? '2.5px solid #ffffff' : undefined,
            }}
          />
        )}

        {/* Color-matched 4-point starburst flare (✦) */}
        {starburst && (
          <span className="pointer-events-none absolute -top-[7px] -right-[7px] z-20 flex h-5 w-5 items-center justify-center">
            <span className="absolute h-[2px] w-full rounded-full bg-gradient-to-r from-transparent via-white to-transparent" />
            <span className="absolute h-full w-[2px] rounded-full bg-gradient-to-b from-transparent via-white to-transparent" />
            <span
              className="h-2 w-2 rounded-full bg-white"
              style={{
                boxShadow: `0 0 8px #ffffff, 0 0 14px rgba(${c.rgb}, 0.95)`,
              }}
            />
          </span>
        )}
      </div>
    );
  }

  if (ghostColor) {
    const gc = BLOCK_COLORS[ghostColor];
    return (
      <div
        style={{
          backgroundColor: `rgba(${gc.rgb}, 0.22)`,
          border: `2px solid ${gc.glow}`,
          boxShadow: `inset 0 0 10px rgba(${gc.rgb}, 0.55)`,
        }}
        className={`${sizeClass} ${compact ? 'rounded-[3px]' : 'rounded-[4px]'}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} ${
        compact ? 'rounded-[3px]' : 'rounded-[5px]'
      } bg-[#16254E]/95 border-t-[2px] border-t-[#091129] border-l border-l-[#0B1533] border-b border-b-sky-400/15 border-r border-r-sky-400/10`}
    />
  );
});
