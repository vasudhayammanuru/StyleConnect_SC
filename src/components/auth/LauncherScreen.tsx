import { useState } from 'react';
import { BrandAppIcon } from '../ui/primitives';

export function LauncherScreen({ onLaunch }: { onLaunch: () => void }) {
  const [launching, setLaunching] = useState(false);

  const handleOpen = () => {
    if (launching) return;
    setLaunching(true);
    window.setTimeout(onLaunch, 240);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-[#EFE5D8] via-[#FAF4EC] to-[#EBDAD4] flex flex-col items-center justify-between px-6 py-12 select-none">
      {/* Subtle top time indicator for authentic phone home-screen feel */}
      <div className="text-center space-y-1 animate-sc-fade-in">
        <p className="font-display text-5xl sm:text-6xl font-medium text-[#241C19]/85 tracking-tight tabular-nums">
          9:41
        </p>
        <p className="text-xs text-[#6E5F57] tracking-wide">
          Tap the StyleConnect icon to launch
        </p>
      </div>

      {/* Centered interactive App Icon (SC shopping bag) */}
      <div className="flex flex-col items-center justify-center my-auto">
        <button
          type="button"
          onClick={handleOpen}
          aria-label="Open StyleConnect"
          className={`group flex flex-col items-center gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#681E2B]/40 rounded-[28px] p-3 transition-transform duration-200 ${
            launching ? 'scale-90 opacity-60' : 'hover:scale-105 active:scale-95'
          }`}
        >
          <span className="relative inline-flex rounded-[22%] shadow-2xl shadow-[#681E2B]/20 ring-1 ring-[#FFFFFF]/70 transition-shadow duration-200 group-hover:shadow-[#681E2B]/30">
            <BrandAppIcon size="xl" />
          </span>
          <span className="text-sm font-medium tracking-wide text-[#241C19]">
            StyleConnect
          </span>
        </button>
      </div>

      {/* Subtle bottom cue */}
      <div className="text-center animate-sc-fade-in">
        <button
          type="button"
          onClick={handleOpen}
          className="text-xs font-medium text-[#681E2B] hover:underline min-h-[44px] px-4 cursor-pointer"
        >
          Open app
        </button>
      </div>
    </div>
  );
}
