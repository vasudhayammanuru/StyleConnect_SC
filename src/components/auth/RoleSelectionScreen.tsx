import { ArrowRight, Scissors, ShoppingBag } from 'lucide-react';
import type { UserRole } from '../../types/models';
import { BackButton, BrandWordmark, Button } from '../ui/primitives';

interface RoleSelectionScreenProps {
  selectedRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  onContinue: () => void;
  onBack: () => void;
}

export function RoleSelectionScreen({
  selectedRole,
  onSelectRole,
  onContinue,
  onBack,
}: RoleSelectionScreenProps) {
  const options: {
    role: UserRole;
    title: string;
    subtitle: string;
    points: string[];
    icon: React.ReactNode;
  }[] = [
    {
      role: 'customer',
      title: 'I’m a Customer',
      subtitle: 'Discover designers and get tailored outfit guidance.',
      points: [
        'Explore verified fashion students & boutique designers',
        'Book free intro or paid styling consultations',
        'Receive Complete Look Studio boards with budget breakdowns',
      ],
      icon: <ShoppingBag className="w-5 h-5" />,
    },
    {
      role: 'designer',
      title: 'I’m a Designer',
      subtitle: 'Showcase your portfolio and earn from styling.',
      points: [
        'Publish your portfolio, specializations & consultation fees',
        'Manage client briefs and chat directly in one inbox',
        'Build and share interactive Complete Look Studio boards',
      ],
      icon: <Scissors className="w-5 h-5" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF7F2] px-5 sm:px-8 py-6 flex flex-col">
      <div className="max-w-2xl w-full mx-auto flex items-center justify-between">
        <BackButton onClick={onBack} />
        <BrandWordmark size="sm" />
      </div>

      <div className="max-w-2xl w-full mx-auto flex-1 flex flex-col justify-center py-8 space-y-7 animate-sc-fade-up">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] leading-tight">
            How will you use StyleConnect?
          </h1>
          <p className="text-sm sm:text-base text-[#6E5F57]">
            Choose your experience. You can also switch views anytime from your profile.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {options.map((option) => {
            const active = selectedRole === option.role;
            return (
              <button
                key={option.role}
                type="button"
                onClick={() => onSelectRole(option.role)}
                className={`text-left p-6 rounded-3xl border transition-all duration-150 cursor-pointer flex flex-col h-full ${
                  active
                    ? 'bg-[#FFFDF9] border-[#681E2B] ring-1 ring-[#681E2B]/20 shadow-md shadow-[#681E2B]/8'
                    : 'bg-[#FFFDF9] border-[#E6DDD0] hover:border-[#C9BBAE]'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center mb-4 transition-colors ${
                    active ? 'bg-[#681E2B] text-[#FAF7F2]' : 'bg-[#F2ECE3] text-[#4F423B]'
                  }`}
                >
                  {option.icon}
                </div>
                <h2 className="font-display text-2xl font-semibold text-[#241C19]">
                  {option.title}
                </h2>
                <p className="text-sm text-[#6E5F57] mt-1">{option.subtitle}</p>
                <ul className="mt-4 pt-4 border-t border-[#EFE7DC] space-y-2 text-xs text-[#4F423B] leading-relaxed">
                  {option.points.map((pt) => (
                    <li key={pt}>· {pt}</li>
                  ))}
                </ul>
              </button>
            );
          })}
        </div>

        <Button onClick={onContinue} fullWidth size="lg">
          <span>Continue as {selectedRole === 'designer' ? 'Designer' : 'Customer'}</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
