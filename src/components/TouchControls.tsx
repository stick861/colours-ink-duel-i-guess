import React, { useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

export type TouchControlKey =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'light'
  | 'heavy'
  | 'special'
  | 'ex'
  | 'dash'
  | 'block'
  | 'reflex'
  | 'burst'
  | 'taunt';

interface TouchControlsProps {
  onPress: (key: TouchControlKey) => void;
  onRelease: (key: TouchControlKey) => void;
}

export const TouchControls: React.FC<TouchControlsProps> = ({ onPress, onRelease }) => {
  const [activeKeys, setActiveKeys] = useState<Partial<Record<TouchControlKey, boolean>>>({});

  const bindButton = (key: TouchControlKey) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setActiveKeys((prev) => ({ ...prev, [key]: true }));
      onPress(key);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setActiveKeys((prev) => ({ ...prev, [key]: false }));
      onRelease(key);
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setActiveKeys((prev) => ({ ...prev, [key]: false }));
      onRelease(key);
    },
    onLostPointerCapture: () => {
      setActiveKeys((prev) => {
        if (!prev[key]) return prev;
        return { ...prev, [key]: false };
      });
      onRelease(key);
    },
  });

  const padBtnClass = (key: TouchControlKey) =>
    `flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[#141417] font-extrabold transition-transform touch-none select-none cursor-pointer ${
      activeKeys[key]
        ? 'bg-[#141417] text-[#FAF8F2] scale-95'
        : 'bg-[#FAF8F2]/85 text-[#141417] shadow-[2px_2px_0px_#141417]'
    }`;

  const actionBtnClass = (key: TouchControlKey, tone: 'ink' | 'red' | 'amber' | 'blue' | 'cyan') => {
    const activeStyle = 'scale-95 brightness-90';
    const baseStyle =
      tone === 'red'
        ? 'bg-[#EC1414]/92 text-white'
        : tone === 'amber'
        ? 'bg-[#F59E0B]/92 text-[#141417]'
        : tone === 'blue'
        ? 'bg-[#0000FF]/88 text-white'
        : tone === 'cyan'
        ? 'bg-[#0EA5E9]/92 text-white'
        : 'bg-[#FAF8F2]/88 text-[#141417]';
    return `flex flex-col items-center justify-center rounded-xl border-2 border-[#141417] font-extrabold shadow-[2px_2px_0px_#141417] transition-transform touch-none select-none cursor-pointer ${baseStyle} ${
      activeKeys[key] ? activeStyle : ''
    }`;
  };

  return (
    <div
      data-testid="touch-controls"
      aria-label="On-screen touch controls"
      className="pointer-events-none fixed inset-x-0 bottom-3 z-20 flex items-end justify-between px-3 sm:px-5"
    >
      {/* Bottom-Left Virtual D-Pad */}
      <div className="pointer-events-auto grid grid-cols-3 gap-1.5 rounded-2xl border-2 border-[#141417]/30 bg-[#141417]/15 p-2">
        <div />
        <button
          type="button"
          tabIndex={-1}
          aria-label="Touch Jump / Up"
          className={padBtnClass('up')}
          {...bindButton('up')}
        >
          <ArrowUp className="h-5 w-5" />
        </button>
        <div />

        <button
          type="button"
          tabIndex={-1}
          aria-label="Touch Move Left"
          className={padBtnClass('left')}
          {...bindButton('left')}
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Touch Crouch / Fast-Fall"
          className={padBtnClass('down')}
          {...bindButton('down')}
        >
          <ArrowDown className="h-5 w-5" />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Touch Move Right"
          className={padBtnClass('right')}
          {...bindButton('right')}
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom-Right Virtual Combat Buttons */}
      <div className="pointer-events-auto flex flex-col items-end gap-1.5 rounded-2xl border-2 border-[#141417]/30 bg-[#141417]/15 p-2">
        {/* Utility Row: Dash, Block/Parry, Colour-Rush Flow, Emergency Ink Burst, Taunt */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Dash"
            className={`${actionBtnClass('dash', 'ink')} h-10 px-2.5 text-[11px]`}
            {...bindButton('dash')}
          >
            DASH
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Block / Parry"
            className={`${actionBtnClass('block', 'blue')} h-10 px-2.5 text-[11px]`}
            {...bindButton('block')}
          >
            BLK
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Colour-Rush Slow-Mo"
            className={`${actionBtnClass('reflex', 'cyan')} h-10 px-2.5 text-[11px]`}
            {...bindButton('reflex')}
          >
            FLOW
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Emergency Ink Burst"
            className={`${actionBtnClass('burst', 'red')} h-10 px-2.5 text-[11px]`}
            {...bindButton('burst')}
          >
            BURST
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Taunt"
            className={`${actionBtnClass('taunt', 'amber')} h-10 px-2 text-[11px]`}
            {...bindButton('taunt')}
          >
            TNT
          </button>
        </div>

        {/* Primary Attack Row: Light, Heavy, Special, EX */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Light Strike"
            className={`${actionBtnClass('light', 'ink')} h-13 w-13 text-sm`}
            {...bindButton('light')}
          >
            <span>L</span>
            <span className="text-[9px] font-bold opacity-75">LIGHT</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Heavy Strike"
            className={`${actionBtnClass('heavy', 'ink')} h-13 w-13 text-sm`}
            {...bindButton('heavy')}
          >
            <span>H</span>
            <span className="text-[9px] font-bold opacity-75">HEAVY</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch Special"
            className={`${actionBtnClass('special', 'red')} h-13 w-13 text-sm`}
            {...bindButton('special')}
          >
            <span>SP</span>
            <span className="text-[9px] font-bold opacity-85">SPEC</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Touch EX Overdrive"
            className={`${actionBtnClass('ex', 'amber')} h-13 w-13 text-sm`}
            {...bindButton('ex')}
          >
            <span>EX</span>
            <span className="text-[9px] font-bold opacity-85">OVER</span>
          </button>
        </div>
      </div>
    </div>
  );
};
