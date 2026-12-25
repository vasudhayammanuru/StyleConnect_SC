import { ArrowRight, CalendarCheck, Heart, Palette, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HERO_IMAGES } from '../../data/seed';
import { formatBudgetRange } from '../../services/lookboardService';
import type { Designer } from '../../types/models';
import { BrandWordmark, Button, SafeImage } from '../ui/primitives';

interface CustomerHomeProps {
  onSelectDesigner: (designer: Designer) => void;
  onExplore: () => void;
  onOpenLookboard: (id?: string) => void;
  onOpenBookings: () => void;
}

export function CustomerHome({
  onSelectDesigner,
  onExplore,
  onOpenLookboard,
  onOpenBookings,
}: CustomerHomeProps) {
  const { state, toggleFavoriteDesigner } = useApp();
  const firstName = state.currentUser?.name.split(' ')[0] ?? 'Priya';
  const featuredLookboard = state.lookboards[0];
  const upcomingConsultation = state.consultations.find(
    (c) => c.status === 'confirmed' || c.status === 'pending'
  );
  const featuredDesigners = state.designers.slice(0, 3);
  const savedDesigners = state.designers.filter((d) => state.favoriteDesignerIds.includes(d.id));

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-9 animate-sc-fade-up">
      {/* Compact mobile top header */}
      <header className="flex items-center justify-between gap-4">
        <div>
          <div className="lg:hidden mb-1">
            <BrandWordmark size="sm" showIcon />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] leading-tight">
            Good evening, {firstName}
          </h1>
          <p className="text-sm text-[#6E5F57] mt-0.5">
            Find your personal designer for what’s next.
          </p>
        </div>
        <button
          type="button"
          onClick={onExplore}
          className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-[#681E2B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Explore all</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </header>

      {/* Primary Focal Anchor: Complete Look Studio Feature Banner */}
      {featuredLookboard && (
        <section className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden shadow-sm shadow-[#241C19]/5 items-stretch">
          <div className="relative aspect-[4/3] md:aspect-auto md:min-h-[290px] bg-[#E8DFD3]">
            <SafeImage
              src={featuredLookboard.mainOutfit.imageUrl ?? HERO_IMAGES.lookboardMain}
              alt={featuredLookboard.title}
              className="w-full h-full object-cover"
              fallbackTitle={featuredLookboard.title}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#241C19]/50 via-transparent to-transparent md:hidden" />
          </div>
          <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[#935A5A]">
                Complete Look Studio · {featuredLookboard.occasion}
              </p>
              <h2 className="font-display text-3xl font-semibold text-[#241C19] leading-tight">
                {featuredLookboard.title}
              </h2>
              <p className="text-sm text-[#6E5F57] leading-relaxed">
                Curated by {featuredLookboard.designerName}. Includes main outfit, fabrics, colour palette, jewellery, footwear, hair, makeup, and budget guide.
              </p>
              <p className="text-sm font-semibold text-[#681E2B] tabular-nums pt-1">
                {formatBudgetRange(featuredLookboard)}
              </p>
            </div>
            <Button onClick={() => onOpenLookboard(featuredLookboard.id)}>
              <Palette className="w-4 h-4" />
              <span>Open Lookboard</span>
            </Button>
          </div>
        </section>
      )}

      {/* Upcoming Consultation Strip */}
      {upcomingConsultation && (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#F2ECE3] rounded-3xl p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#FFFDF9] text-[#681E2B] flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-[#6E5F57]">
                Next consultation · {upcomingConsultation.status === 'confirmed' ? 'Confirmed' : 'Pending confirmation'}
              </p>
              <p className="text-base font-semibold text-[#241C19] mt-0.5">
                {upcomingConsultation.designerName} — {upcomingConsultation.brief.occasion}
              </p>
              <p className="text-xs text-[#4F423B] mt-0.5 tabular-nums">
                {upcomingConsultation.brief.preferredDate} · {upcomingConsultation.brief.preferredSlot} · {upcomingConsultation.type}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onOpenBookings}>
            View Booking
          </Button>
        </section>
      )}

      {/* Featured Designers */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#241C19]">
              Curated designers
            </h2>
            <p className="text-xs text-[#6E5F57] mt-0.5">
              Independent talent and boutique stylists ready this week
            </p>
          </div>
          <button
            type="button"
            onClick={onExplore}
            className="text-xs font-medium text-[#681E2B] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            See all ({state.designers.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {featuredDesigners.map((designer) => {
            const isSaved = state.favoriteDesignerIds.includes(designer.id);
            return (
              <article
                key={designer.id}
                className="group bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden flex flex-col transition-shadow hover:shadow-md hover:shadow-[#241C19]/6"
              >
                <div className="relative aspect-[4/5] bg-[#E8DFD3] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onSelectDesigner(designer)}
                    className="block w-full h-full cursor-pointer text-left"
                    aria-label={`View ${designer.name} profile`}
                  >
                    <SafeImage
                      src={designer.heroImage}
                      alt={`${designer.name} — ${designer.studioName}`}
                      className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                      fallbackTitle={designer.name}
                      fallbackSubtitle={designer.studioName}
                      fallbackGradient={designer.accentGradient}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteDesigner(designer.id)}
                    aria-label={isSaved ? 'Remove from favourites' : 'Save designer'}
                    className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-full bg-[#FAF7F2]/90 backdrop-blur-sm flex items-center justify-center text-[#681E2B] hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#681E2B]' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDesigner(designer)}
                  className="p-4 text-left flex-1 flex flex-col justify-between gap-2 cursor-pointer"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-2xl font-semibold text-[#241C19] leading-tight">
                        {designer.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#241C19] tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 fill-[#B57878] text-[#B57878]" />
                        {designer.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5F57] mt-0.5">
                      {designer.studioName} · {designer.city}
                    </p>
                    <p className="text-xs text-[#4F423B] mt-2">
                      {designer.specializations.slice(0, 2).join(' · ')}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-[#F2ECE3] flex items-center justify-between text-xs">
                    <span className="text-[#6E5F57]">{designer.availability}</span>
                    <span className="font-semibold text-[#681E2B] tabular-nums">
                      {designer.offersFreeIntro
                        ? 'Free intro'
                        : `₹${designer.consultationFee}`}
                    </span>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Saved Designers Row */}
      {savedDesigners.length > 0 && (
        <section className="space-y-3 pt-1">
          <h2 className="font-display text-2xl font-semibold text-[#241C19]">
            Saved favourites
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savedDesigners.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDesigner(d)}
                className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#FFFDF9] border border-[#ECE4D8] hover:border-[#C9BBAE] text-left transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#241C19] truncate">{d.name}</p>
                  <p className="text-xs text-[#6E5F57] truncate">
                    {d.studioName} · {d.specializations[0]} · {d.availability}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#681E2B] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
