import { memo } from 'react';
import { BlockColor } from '../puzzle/types';

interface BlockCellProps {
  color: BlockColor | null;
  ghostColor?: BlockColor | null;
  willClearHighlight?: boolean;
  clearing?: boolean;
  sizeClass?: string;
}

// Vibrant Block Blast glossy 3D beveled colors inspired by reference screenshots
const FILLED_CLASSES: Record<BlockColor, string> = {
  cyan: 'bg-sky-400 border-t-[3px] border-t-sky-200 border-l-[2px] border-l-sky-300 border-b-[3px] border-b-sky-700 border-r-[2px] border-r-sky-600',
  amber: 'bg-yellow-400 border-t-[3px] border-t-yellow-100 border-l-[2px] border-l-yellow-200 border-b-[3px] border-b-amber-600 border-r-[2px] border-r-amber-600',
  emerald: 'bg-emerald-500 border-t-[3px] border-t-emerald-200 border-l-[2px] border-l-emerald-300 border-b-[3px] border-b-emerald-800 border-r-[2px] border-r-emerald-700',
  rose: 'bg-rose-500 border-t-[3px] border-t-rose-200 border-l-[2px] border-l-rose-300 border-b-[3px] border-b-rose-800 border-r-[2px] border-r-rose-700',
  blue: 'bg-blue-500 border-t-[3px] border-t-blue-200 border-l-[2px] border-l-blue-300 border-b-[3px] border-b-blue-800 border-r-[2px] border-r-blue-700',
  orange: 'bg-orange-500 border-t-[3px] border-t-orange-200 border-l-[2px] border-l-orange-300 border-b-[3px] border-b-orange-800 border-r-[2px] border-r-orange-700',
  violet: 'bg-purple-500 border-t-[3px] border-t-purple-200 border-l-[2px] border-l-purple-300 border-b-[3px] border-b-purple-800 border-r-[2px] border-r-purple-700',
};

const INNER_PIP_CLASSES: Record<BlockColor, string> = {
  cyan: 'bg-sky-600/45 border-sky-200/45',
  amber: 'bg-amber-600/40 border-yellow-100/55',
  emerald: 'bg-emerald-800/45 border-emerald-200/45',
  rose: 'bg-rose-800/45 border-rose-200/45',
  blue: 'bg-blue-800/45 border-blue-200/45',
  orange: 'bg-orange-800/45 border-orange-200/45',
  violet: 'bg-purple-800/45 border-purple-200/45',
};

const CLEAR_GLOW_CLASSES: Record<BlockColor, string> = {
  cyan: 'bg-sky-300',
  amber: 'bg-yellow-200',
  emerald: 'bg-emerald-300',
  rose: 'bg-rose-300',
  blue: 'bg-blue-300',
  orange: 'bg-orange-300',
  violet: 'bg-purple-300',
};

const GHOST_CLASSES: Record<BlockColor, string> = {
  cyan: 'bg-sky-400/35 border-2 border-sky-200/85',
  amber: 'bg-yellow-400/35 border-2 border-yellow-200/85',
  emerald: 'bg-emerald-400/35 border-2 border-emerald-200/85',
  rose: 'bg-rose-400/35 border-2 border-rose-200/85',
  blue: 'bg-blue-400/35 border-2 border-blue-200/85',
  orange: 'bg-orange-400/35 border-2 border-orange-200/85',
  violet: 'bg-purple-400/35 border-2 border-purple-200/85',
};

export const BlockCell = memo(function BlockCell({
  color,
  ghostColor = null,
  willClearHighlight = false,
  clearing = false,
  sizeClass = 'h-full w-full',
}: BlockCellProps) {
  if (clearing && color) {
    return (
      <div
        className={`${sizeClass} rounded-[6px] ${CLEAR_GLOW_CLASSES[color]} animate-clear-cell`}
      />
    );
  }

  if (color) {
    return (
      <div
        className={`${sizeClass} relative flex items-center justify-center rounded-[6px] ${FILLED_CLASSES[color]} ${
          willClearHighlight ? 'ring-2 ring-yellow-200 brightness-125' : ''
        }`}
      >
        <span
          className={`pointer-events-none h-[36%] w-[36%] rounded-full border ${INNER_PIP_CLASSES[color]}`}
        />
      </div>
    );
  }

  if (ghostColor) {
    return (
      <div
        className={`${sizeClass} rounded-[6px] ${GHOST_CLASSES[ghostColor]}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-[6px] bg-[#18274F]/95 border-t border-t-[#0E1833] border-b border-b-blue-800/35`}
    />
  );
});
