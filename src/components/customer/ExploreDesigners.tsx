import { useMemo, useState } from 'react';
import { Heart, Search, Star, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SPECIALIZATIONS } from '../../data/seed';
import { filterDesigners } from '../../services/designerService';
import type { AvailabilityStatus, Designer, Specialization } from '../../types/models';
import { EmptyState, SafeImage } from '../ui/primitives';

export function ExploreDesigners({
  onSelectDesigner,
}: {
  onSelectDesigner: (designer: Designer) => void;
}) {
  const { state, toggleFavoriteDesigner } = useApp();
  const [query, setQuery] = useState('');
  const [specialization, setSpecialization] = useState<Specialization | 'All'>('All');
  const [priceBand, setPriceBand] = useState<'All' | 'Free' | 'Under ₹500' | '₹500+'>('All');
  const [availability, setAvailability] = useState<AvailabilityStatus | 'All'>('All');

  const results = useMemo(
    () =>
      filterDesigners(state.designers, {
        query,
        specialization,
        priceBand,
        availability,
      }),
    [state.designers, query, specialization, priceBand, availability]
  );

  const resetFilters = () => {
    setQuery('');
    setSpecialization('All');
    setPriceBand('All');
    setAvailability('All');
  };

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-6 animate-sc-fade-up">
      <header className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19]">
          Explore designers
        </h1>
        <p className="text-sm text-[#6E5F57]">
          Search by specialization, consultation price, or availability.
        </p>
      </header>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#85756C] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search name, city, or style (e.g. Bridal, Mumbai)…"
          className="w-full min-h-[50px] pl-11 pr-10 rounded-2xl bg-[#FFFDF9] border border-[#DFD5C7] text-sm text-[#241C19] placeholder:text-[#9C8D84] focus:outline-none focus:border-[#681E2B]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="min-w-[40px] min-h-[40px] absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center text-[#6E5F57] hover:text-[#241C19] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Interactive Filter Tabs */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {(['All', ...SPECIALIZATIONS] as const).map((spec) => (
            <button
              key={spec}
              type="button"
              onClick={() => setSpecialization(spec)}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                specialization === spec
                  ? 'bg-[#681E2B] text-[#FAF7F2]'
                  : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
              }`}
            >
              {spec}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by price"
            value={priceBand}
            onChange={(e) => setPriceBand(e.target.value as typeof priceBand)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FFFDF9] border border-[#DFD5C7] text-xs font-medium text-[#241C19] focus:outline-none focus:border-[#681E2B] cursor-pointer"
          >
            <option value="All">Any price</option>
            <option value="Free">Offers free intro</option>
            <option value="Under ₹500">Under ₹500</option>
            <option value="₹500+">₹500+</option>
          </select>

          <select
            aria-label="Filter by availability"
            value={availability}
            onChange={(e) => setAvailability(e.target.value as typeof availability)}
            className="min-h-[40px] px-3.5 rounded-xl bg-[#FFFDF9] border border-[#DFD5C7] text-xs font-medium text-[#241C19] focus:outline-none focus:border-[#681E2B] cursor-pointer"
          >
            <option value="All">Any availability</option>
            <option value="Available Today">Available Today</option>
            <option value="This Week">This Week</option>
            <option value="By Appointment">By Appointment</option>
          </select>

          <span className="text-xs text-[#6E5F57] ml-auto tabular-nums">
            {results.length} {results.length === 1 ? 'designer' : 'designers'}
          </span>
        </div>
      </div>

      {/* Results grid */}
      {results.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No designers match those filters"
          description="Try broadening your specialization, price range, or availability window."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {results.map((designer) => {
            const isSaved = state.favoriteDesignerIds.includes(designer.id);
            return (
              <article
                key={designer.id}
                className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden flex flex-col hover:shadow-md hover:shadow-[#241C19]/5 transition-shadow"
              >
                <div className="relative aspect-[4/3] bg-[#E8DFD3] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => onSelectDesigner(designer)}
                    className="block w-full h-full cursor-pointer text-left"
                  >
                    <SafeImage
                      src={designer.heroImage}
                      alt={designer.name}
                      className="w-full h-full object-cover object-top"
                      fallbackTitle={designer.name}
                      fallbackSubtitle={designer.tier}
                      fallbackGradient={designer.accentGradient}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteDesigner(designer.id)}
                    aria-label={isSaved ? 'Remove favourite' : 'Save favourite'}
                    className="absolute top-3 right-3 min-w-[40px] min-h-[40px] rounded-full bg-[#FAF7F2]/90 flex items-center justify-center text-[#681E2B] cursor-pointer"
                  >
                    <Heart className={`w-4 h-4 ${isSaved ? 'fill-[#681E2B]' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectDesigner(designer)}
                  className="p-4 text-left flex-1 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-[#241C19] leading-tight">
                          {designer.name}
                        </h2>
                        <p className="text-xs text-[#6E5F57] mt-0.5">
                          {designer.tier} · {designer.city}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#241C19] tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#B57878] text-[#B57878]" />
                        {designer.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-xs text-[#4F423B] mt-2.5">
                      {designer.specializations.join(' · ')}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#F2ECE3] flex items-center justify-between text-xs">
                    <span className="text-[#6E5F57]">{designer.availability}</span>
                    <span className="font-semibold text-[#681E2B] tabular-nums">
                      {designer.consultationFee === 0
                        ? 'Free'
                        : `₹${designer.consultationFee}${designer.offersFreeIntro ? ' · Free intro' : ''}`}
                    </span>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
