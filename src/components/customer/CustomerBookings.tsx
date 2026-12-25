import { CalendarCheck, Palette } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Button, EmptyState } from '../ui/primitives';

export function CustomerBookings({
  onExplore,
  onOpenLookboard,
}: {
  onExplore: () => void;
  onOpenLookboard: (lookboardId: string) => void;
}) {
  const { state } = useApp();
  const statusLabel = {
    pending: 'Pending confirmation',
    confirmed: 'Confirmed',
    completed: 'Completed',
    declined: 'Declined',
  };

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-7 animate-sc-fade-up">
      <header className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19]">
          Bookings & looks
        </h1>
        <p className="text-sm text-[#6E5F57]">
          Your upcoming consultations, briefs, and curated lookboards.
        </p>
      </header>

      {state.consultations.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="w-6 h-6" />}
          title="No consultations booked yet"
          description="Explore designers and book a free intro or styling session to receive your Complete Lookboard."
          actionLabel="Explore Designers"
          onAction={onExplore}
        />
      ) : (
        <div className="space-y-4">
          {state.consultations.map((con) => (
            <article
              key={con.id}
              className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#6E5F57]">
                    {statusLabel[con.status]} · {con.type} ·{' '}
                    <span className="tabular-nums">
                      {con.fee === 0 ? 'Free' : `₹${con.fee}`}
                    </span>
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#241C19] mt-0.5">
                    {con.brief.occasion}
                  </h2>
                  <p className="text-xs text-[#4F423B] mt-0.5">
                    with {con.designerName} · {con.designerStudio}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#681E2B] tabular-nums">
                  {con.brief.preferredDate} · {con.brief.preferredSlot}
                </span>
              </div>

              <div className="pt-3 border-t border-[#F2ECE3] text-xs text-[#4F423B] space-y-1">
                <p>
                  <span className="text-[#85756C]">Budget:</span>{' '}
                  <span className="tabular-nums">{con.brief.budgetRange}</span>
                </p>
                {con.brief.preferredColors.length > 0 && (
                  <p>
                    <span className="text-[#85756C]">Colours:</span>{' '}
                    {con.brief.preferredColors.join(', ')}
                  </p>
                )}
                <p className="leading-relaxed">
                  <span className="text-[#85756C]">Brief:</span> {con.brief.inspirationNotes}
                </p>
              </div>

              {con.lookboardId && (
                <div className="pt-1">
                  <Button
                    size="sm"
                    variant="rose"
                    onClick={() => onOpenLookboard(con.lookboardId!)}
                  >
                    <Palette className="w-4 h-4" />
                    <span>View Complete Lookboard</span>
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
