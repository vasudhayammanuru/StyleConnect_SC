import { ArrowRight } from 'lucide-react';
import { HERO_IMAGES } from '../../data/seed';
import { BrandWordmark, Button, SafeImage } from '../ui/primitives';

interface WelcomeScreenProps {
  onGetStarted: () => void;
  onLogin: () => void;
  onQuickDemo: (role: 'customer' | 'designer') => void;
  onReplayLaunch?: () => void;
  onOpenAdmin?: () => void;
}

export function WelcomeScreen({
  onGetStarted,
  onLogin,
  onQuickDemo,
  onReplayLaunch,
  onOpenAdmin,
}: WelcomeScreenProps) {
  return (
    <div className="min-h-screen bg-[#FAF7F2] grid grid-cols-1 lg:grid-cols-2 lg:items-stretch">
      {/* Editorial fashion photography panel */}
      <div className="relative h-[54vh] lg:h-auto lg:min-h-screen overflow-hidden bg-[#E8DFD3]">
        <SafeImage
          src={HERO_IMAGES.welcomeAtelier}
          alt="Model wearing ivory and dusty rose silk ensemble in sunlit atelier"
          className="w-full h-full object-cover object-top"
          fallbackTitle="StyleConnect Atelier"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#241C19]/80 via-[#241C19]/25 to-transparent lg:bg-gradient-to-t lg:from-[#241C19]/75 lg:via-transparent lg:to-transparent" />
        <div className="absolute top-6 left-6 lg:top-10 lg:left-10">
          <BrandWordmark light size="md" showIcon />
        </div>
        <div className="absolute bottom-7 left-6 right-6 lg:bottom-12 lg:left-10 lg:right-10 text-[#FAF7F2]">
          <p className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold leading-[1.1] max-w-md">
            Personal fashion guidance, made approachable.
          </p>
        </div>
      </div>

      {/* Onboarding CTA panel */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-10 lg:px-16 lg:py-16 bg-[#FAF7F2]">
        <div className="flex items-center justify-between gap-4">
          <p className="hidden lg:block text-xs text-[#6E5F57] tracking-wide">
            Your Style · Your Designer · Your Confidence
          </p>
          {onReplayLaunch && (
            <button
              type="button"
              onClick={onReplayLaunch}
              className="ml-auto text-xs font-medium text-[#681E2B] hover:underline min-h-[36px] cursor-pointer whitespace-nowrap"
            >
              Replay app icon launch
            </button>
          )}
        </div>

        <div className="max-w-md w-full mx-auto lg:mx-0 space-y-6 my-auto">
          <div className="space-y-2.5">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] leading-tight">
              Your wardrobe deserves a designer’s eye.
            </h1>
            <p className="text-sm sm:text-base text-[#6E5F57] leading-relaxed">
              Book free or affordable consultations with emerging fashion students, independent stylists, and boutique designers. Receive curated Complete Look Studio boards tailored to every occasion.
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <Button onClick={onGetStarted} fullWidth size="lg">
              <span>Create Account</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button onClick={onLogin} fullWidth size="lg" variant="secondary">
              Log In
            </Button>
          </div>

          <div className="pt-5 border-t border-[#E6DDD0]">
            <p className="text-xs text-[#6E5F57] mb-3">
              Explore immediately with a sample workspace:
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                size="sm"
                fullWidth
                onClick={() => onQuickDemo('customer')}
              >
                Customer Preview
              </Button>
              <Button
                variant="outline"
                size="sm"
                fullWidth
                onClick={() => onQuickDemo('designer')}
              >
                Designer Preview
              </Button>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-center sm:text-left">
          <p className="text-xs text-[#85756C]">
            Trusted by independent ateliers across Hyderabad, Bengaluru, Mumbai, Delhi &amp; Kolkata.
          </p>
          {onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-xs font-medium text-[#681E2B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Admin Console
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
