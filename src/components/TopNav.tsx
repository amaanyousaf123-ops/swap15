import React from 'react';
import type { ActiveView } from '../types/swap15';

interface TopNavProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  onPrimaryAction: () => void;
}

const NAV_ITEMS: { id: ActiveView; label: string }[] = [
  { id: 'waitlist', label: 'Waitlist' },
  { id: 'matches', label: 'Matches' },
  { id: 'call', label: 'Call Room' },
  { id: 'social', label: 'Social' },
  { id: 'admin', label: 'Admin' },
];

export const TopNav: React.FC<TopNavProps> = ({
  activeView,
  onSelectView,
  onPrimaryAction,
}) => {
  const isCallRoom = activeView === 'call';

  const primaryLabel =
    activeView === 'waitlist'
      ? 'Explore MVP'
      : activeView === 'admin'
      ? 'View Matches'
      : 'Start 15m Call';

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors duration-200 ${
        isCallRoom
          ? 'bg-[#0d1117]/95 border-white/10 text-white backdrop-blur-sm'
          : 'bg-white/95 border-gray-200 text-gray-900 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectView('waitlist')}
          className={`font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 ${
            isCallRoom ? 'text-white' : 'text-gray-950'
          }`}
        >
          Swap15
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 ${
                  isCallRoom
                    ? active
                      ? 'text-white'
                      : 'text-gray-400 hover:text-white'
                    : active
                    ? 'text-gray-950'
                    : 'text-gray-600 hover:text-gray-950'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className={`absolute inset-x-0 -bottom-[21px] h-[2px] ${
                      isCallRoom ? 'bg-blue-400' : 'bg-blue-700'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-blue-800 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            {primaryLabel}
          </button>
        </div>
      </div>

      {/* Compact single-row mobile navigation keeping total sticky height under 15% */}
      <nav
        aria-label="Mobile navigation"
        className={`flex md:hidden items-center justify-between gap-2 border-t px-4 py-1.5 overflow-x-auto ${
          isCallRoom ? 'border-white/10 bg-[#0d1117]' : 'border-gray-100 bg-white'
        }`}
      >
        {NAV_ITEMS.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`px-2 py-1 text-xs font-medium whitespace-nowrap shrink-0 rounded transition-colors ${
                isCallRoom
                  ? active
                    ? 'text-white bg-white/10'
                    : 'text-gray-400'
                  : active
                  ? 'text-blue-700 bg-blue-50'
                  : 'text-gray-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
