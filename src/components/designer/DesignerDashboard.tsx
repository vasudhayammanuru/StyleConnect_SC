import { ArrowRight, Palette, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BrandWordmark, Button } from '../ui/primitives';

interface DesignerDashboardProps {
  onOpenRequests: () => void;
  onOpenPortfolio: () => void;
  onOpenStudio: (lookboardId?: string) => void;
}

export function DesignerDashboard({
  onOpenRequests,
  onOpenPortfolio,
  onOpenStudio,
}: DesignerDashboardProps) {
  const { state, activeDesignerProfile, updateConsultationStatus } = useApp();
  const pending = state.consultations.filter((c) => c.status === 'pending');
  const confirmed = state.consultations.filter((c) => c.status === 'confirmed');
  const revisionBoards = state.lookboards.filter((lb) => lb.status === 'revision_requested');

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-8 animate-sc-fade-up">
      {/* Header */}
      <header className="flex items-start justify-between gap-4">
        <div>
          <div className="lg:hidden mb-1">
            <BrandWordmark size="sm" showIcon />
          </div>
          <p className="text-xs text-[#6E5F57]">
            {activeDesignerProfile.studioName} · {activeDesignerProfile.availability}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] leading-tight mt-0.5">
            Welcome, {activeDesignerProfile.name.split(' ')[0]}
          </h1>
        </div>
        <Button size="sm" onClick={() => onOpenStudio()}>
          <Palette className="w-4 h-4" />
          <span className="hidden sm:inline">Look Studio</span>
        </Button>
      </header>

      {/* Clean Studio Metrics Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Pending requests', value: String(pending.length), sub: 'Awaiting reply' },
          { label: 'Confirmed sessions', value: String(confirmed.length), sub: 'This week' },
          {
            label: 'Complete lookboards',
            value: String(state.lookboards.length),
            sub: revisionBoards.length ? `${revisionBoards.length} revision open` : 'All up to date',
          },
          {
            label: 'Studio rating',
            value: activeDesignerProfile.rating.toFixed(1),
            sub: `${activeDesignerProfile.reviewCount} reviews`,
            star: true,
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 space-y-1.5"
          >
            <p className="text-xs text-[#6E5F57]">{metric.label}</p>
            <p className="font-display text-3xl font-semibold text-[#241C19] tabular-nums flex items-center gap-1.5">
              {metric.star && <Star className="w-5 h-5 fill-[#B57878] text-[#B57878]" />}
              {metric.value}
            </p>
            <p className="text-[11px] text-[#85756C] tabular-nums">{metric.sub}</p>
          </div>
        ))}
      </section>

      {/* Focal Action: Complete Look Studio */}
      <section className="bg-[#F2ECE3] rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <p className="text-xs font-medium text-[#935A5A]">Signature workflow</p>
          <h2 className="font-display text-3xl font-semibold text-[#241C19]">
            Complete Look Studio
          </h2>
          <p className="text-sm text-[#4F423B] leading-relaxed">
            Assemble main outfits, fabrics, colour palettes, jewellery, footwear, hair, makeup, and budgets in one shareable client board.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Button onClick={() => onOpenStudio(state.lookboards[0]?.id)}>
            Open Studio
          </Button>
          <Button variant="outline" onClick={onOpenPortfolio}>
            Upload Portfolio
          </Button>
        </div>
      </section>

      {/* Incoming Request Preview */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#241C19]">
            Recent client requests
          </h2>
          <button
            type="button"
            onClick={onOpenRequests}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#681E2B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Manage all</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="space-y-3">
          {state.consultations.slice(0, 2).map((con) => (
            <article
              key={con.id}
              className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <p className="text-xs text-[#6E5F57] tabular-nums">
                  {con.customerName} · {con.type} · {con.brief.preferredDate} at {con.brief.preferredSlot}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#241C19]">
                  {con.brief.occasion}
                </h3>
                <p className="text-xs text-[#4F423B] tabular-nums">
                  Budget {con.brief.budgetRange} · {con.brief.preferredColors.join(', ')}
                </p>
              </div>
              {con.status === 'pending' ? (
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => updateConsultationStatus(con.id, 'confirmed')}
                  >
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateConsultationStatus(con.id, 'declined')}
                  >
                    Decline
                  </Button>
                </div>
              ) : (
                <span className="text-xs font-medium text-[#681E2B] capitalize shrink-0">
                  {con.status}
                </span>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Latest Customer Reviews */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#241C19]">
          Client reviews
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {activeDesignerProfile.reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 space-y-2"
            >
              <div className="flex items-center justify-between text-xs text-[#6E5F57]">
                <span className="font-semibold text-[#241C19]">{rev.customerName}</span>
                <span className="tabular-nums">{rev.date}</span>
              </div>
              <p className="text-xs text-[#935A5A]">{rev.occasion}</p>
              <p className="text-sm text-[#4F423B] leading-relaxed">“{rev.comment}”</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
