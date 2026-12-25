import { useEffect } from 'react';
import { BrandLogoEmblem } from '../ui/primitives';

export function SplashScreen({ onContinue }: { onContinue: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onContinue, 2200);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <button
      type="button"
      onClick={onContinue}
      className="w-full min-h-screen bg-[#FAF4EC] flex flex-col items-center justify-center px-8 text-center cursor-pointer focus:outline-none"
      aria-label="Continue to StyleConnect"
    >
      <div className="animate-sc-fade-up flex flex-col items-center space-y-6">
        <BrandLogoEmblem size="xl" />

        <div className="space-y-1.5">
          <p className="text-sm sm:text-base text-[#6E5F57] tracking-wide">
            Your Style. Your Designer. Your Confidence.
          </p>
        </div>

        <div className="pt-2">
          <span className="inline-block w-20 h-[2px] bg-[#E8DFD3] rounded-full overflow-hidden">
            <span className="block h-full w-1/2 bg-[#681E2B] animate-sc-skeleton" />
          </span>
        </div>
      </div>
    </button>
  );
}
