import { Heart, MessageCircle, Star } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Designer } from '../../types/models';
import { BackButton, Button, SafeImage } from '../ui/primitives';

interface DesignerProfileProps {
  designer: Designer;
  onBack: () => void;
  onBook: (designer: Designer) => void;
  onMessage: (designer: Designer) => void;
}

export function DesignerProfile({ designer, onBack, onBook, onMessage }: DesignerProfileProps) {
  const { state, toggleFavoriteDesigner } = useApp();
  const isSaved = state.favoriteDesignerIds.includes(designer.id);

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-28">
      {/* Top bar */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E6DDD0]">
        <div className="max-w-4xl mx-auto px-5 h-[56px] flex items-center justify-between">
          <BackButton onClick={onBack} label="Back" />
          <button
            type="button"
            onClick={() => toggleFavoriteDesigner(designer.id)}
            aria-label={isSaved ? 'Remove from saved designers' : 'Save designer'}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-full text-[#681E2B] hover:bg-[#F2ECE3] cursor-pointer"
          >
            <Heart className={`w-5 h-5 ${isSaved ? 'fill-[#681E2B]' : ''}`} />
          </button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-5 py-6 space-y-8 animate-sc-fade-up">
        {/* Hero section */}
        <section className="grid grid-cols-1 md:grid-cols-[0.95fr_1.15fr] gap-6 items-stretch">
          <div className="rounded-3xl overflow-hidden bg-[#E8DFD3] aspect-[4/5] md:aspect-auto md:min-h-[360px]">
            <SafeImage
              src={designer.heroImage}
              alt={designer.name}
              className="w-full h-full object-cover object-top"
              fallbackTitle={designer.name}
              fallbackSubtitle={designer.studioName}
              fallbackGradient={designer.accentGradient}
            />
          </div>

          <div className="flex flex-col justify-between bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 sm:p-7 space-y-5">
            <div className="space-y-3">
              <p className="text-xs text-[#6E5F57]">
                {designer.studioName} · {designer.tier} · {designer.city}
              </p>
              <h1 className="font-display text-4xl font-semibold text-[#241C19] leading-tight">
                {designer.name}
              </h1>
              <p className="text-sm text-[#4F423B] leading-relaxed">{designer.bio}</p>

              <p className="text-xs font-medium text-[#935A5A] pt-1">
                {designer.specializations.join(' · ')}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EFE7DC]">
              <div>
                <p className="font-display text-2xl font-semibold text-[#241C19] tabular-nums flex items-center gap-1">
                  <Star className="w-4 h-4 fill-[#B57878] text-[#B57878]" />
                  {designer.rating.toFixed(1)}
                </p>
                <p className="text-[11px] text-[#6E5F57] tabular-nums">
                  {designer.reviewCount} reviews
                </p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#241C19] tabular-nums">
                  {designer.completedLooks}
                </p>
                <p className="text-[11px] text-[#6E5F57]">Looks styled</p>
              </div>
              <div>
                <p className="font-display text-2xl font-semibold text-[#681E2B] tabular-nums">
                  {designer.consultationFee === 0 ? 'Free' : `₹${designer.consultationFee}`}
                </p>
                <p className="text-[11px] text-[#6E5F57]">
                  {designer.offersFreeIntro ? 'Free intro avail.' : 'Per session'}
                </p>
              </div>
            </div>

            <div className="hidden md:flex gap-3 pt-2">
              <Button fullWidth onClick={() => onBook(designer)}>
                Book Consultation
              </Button>
              <Button variant="secondary" onClick={() => onMessage(designer)}>
                <MessageCircle className="w-4 h-4" />
                <span>Message</span>
              </Button>
            </div>
          </div>
        </section>

        {/* Portfolio Gallery */}
        <section className="space-y-4">
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#241C19]">
              Portfolio
            </h2>
            <span className="text-xs text-[#6E5F57] tabular-nums">
              {designer.portfolio.length} works
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {designer.portfolio.map((item) => (
              <article
                key={item.id}
                className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#E8DFD3] overflow-hidden">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={item.title}
                    fallbackSubtitle={item.category}
                    fallbackGradient={designer.accentGradient}
                  />
                </div>
                <div className="p-4 space-y-2">
                  <p className="text-[11px] text-[#6E5F57]">
                    {item.category} · {item.year}
                  </p>
                  <h3 className="font-display text-xl font-semibold text-[#241C19] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#4F423B] leading-relaxed">{item.description}</p>
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-1.5">
                      {item.palette.map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-4 rounded-full border border-[#DFD5C7]"
                          style={{ backgroundColor: hex }}
                          aria-label={hex}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-[#681E2B] tabular-nums">
                      {item.estimatedRange}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Client Reviews */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#241C19]">
            Client reflections
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {designer.reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#6E5F57]">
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

      {/* Mobile Sticky Bottom CTA */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 p-4 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2] to-transparent pb-safe">
        <div className="flex gap-2.5">
          <Button variant="secondary" onClick={() => onMessage(designer)} aria-label="Message designer">
            <MessageCircle className="w-5 h-5" />
          </Button>
          <Button fullWidth size="lg" onClick={() => onBook(designer)}>
            Book Consultation
          </Button>
        </div>
      </div>
    </div>
  );
}
