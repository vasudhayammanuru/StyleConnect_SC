import { useState } from 'react';
import { Inbox, Palette } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Consultation, ConsultationStatus } from '../../types/models';
import { Button, EmptyState } from '../ui/primitives';

export function DesignerRequests({
  onOpenStudio,
}: {
  onOpenStudio: (lookboardId?: string, consultation?: Consultation) => void;
}) {
  const { state, updateConsultationStatus } = useApp();
  const [filter, setFilter] = useState<'all' | ConsultationStatus>('all');

  const filtered =
    filter === 'all'
      ? state.consultations
      : state.consultations.filter((c) => c.status === filter);

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-6 animate-sc-fade-up">
      <header className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19]">
          Customer requests
        </h1>
        <p className="text-sm text-[#6E5F57]">
          Review style briefs, confirm bookings, and prepare personalized lookboards.
        </p>
      </header>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['all', 'pending', 'confirmed', 'completed', 'declined'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === tab
                ? 'bg-[#681E2B] text-[#FAF7F2]'
                : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="w-6 h-6" />}
          title="No requests in this view"
          description="Try another filter tab to view incoming or completed consultations."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((con) => (
            <article
              key={con.id}
              className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-[#6E5F57] tabular-nums">
                    {con.customerName} · {con.type} ·{' '}
                    {con.fee === 0 ? 'Free' : `₹${con.fee}`}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#241C19] mt-0.5">
                    {con.brief.occasion}
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#681E2B] capitalize">
                  {con.status} · {con.brief.preferredDate}
                </span>
              </div>

              <div className="text-xs text-[#4F423B] space-y-1.5 pt-3 border-t border-[#F2ECE3]">
                <p>
                  <span className="text-[#85756C]">Slot:</span>{' '}
                  <span className="tabular-nums">{con.brief.preferredSlot}</span>
                </p>
                <p>
                  <span className="text-[#85756C]">Budget:</span>{' '}
                  <span className="tabular-nums">{con.brief.budgetRange}</span>
                </p>
                <p>
                  <span className="text-[#85756C]">Colours:</span>{' '}
                  {con.brief.preferredColors.join(', ')}
                </p>
                <p className="leading-relaxed">
                  <span className="text-[#85756C]">Inspiration:</span>{' '}
                  {con.brief.inspirationNotes}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                {con.status === 'pending' && (
                  <>
                    <Button
                      size="sm"
                      onClick={() => updateConsultationStatus(con.id, 'confirmed')}
                    >
                      Accept Request
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => updateConsultationStatus(con.id, 'declined')}
                    >
                      Decline
                    </Button>
                  </>
                )}
                {con.status === 'confirmed' && (
                  <>
                    <Button
                      size="sm"
                      onClick={() => onOpenStudio(con.lookboardId, con)}
                    >
                      <Palette className="w-4 h-4" />
                      <span>{con.lookboardId ? 'Open / Share Lookboard' : 'Prepare Lookboard'}</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => updateConsultationStatus(con.id, 'completed')}
                    >
                      Mark Completed
                    </Button>
                  </>
                )}
                {con.status === 'completed' && (
                  <Button
                    size="sm"
                    variant={con.lookboardId ? 'rose' : 'primary'}
                    onClick={() => onOpenStudio(con.lookboardId, con)}
                  >
                    <Palette className="w-4 h-4" />
                    <span>{con.lookboardId ? 'Open / Share Lookboard' : 'Prepare Lookboard'}</span>
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
