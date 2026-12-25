import React, { useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SPECIALIZATIONS } from '../../data/seed';
import type { AvailabilityStatus, Specialization } from '../../types/models';
import { Avatar, Button, InputField, TextAreaField } from '../ui/primitives';

export function DesignerProfileSettings() {
  const { activeDesignerProfile, updateDesignerSettings, switchRole, logout } = useApp();
  const [fee, setFee] = useState(String(activeDesignerProfile.consultationFee));
  const [offersFreeIntro, setOffersFreeIntro] = useState(activeDesignerProfile.offersFreeIntro);
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    activeDesignerProfile.availability
  );
  const [bio, setBio] = useState(activeDesignerProfile.bio);
  const [specs, setSpecs] = useState<Specialization[]>(activeDesignerProfile.specializations);

  const toggleSpec = (spec: Specialization) => {
    setSpecs((prev) =>
      prev.includes(spec) ? prev.filter((s) => s !== spec) : [...prev, spec]
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateDesignerSettings(activeDesignerProfile.id, {
      consultationFee: Math.max(0, Number(fee) || 0),
      offersFreeIntro,
      availability,
      bio: bio.trim(),
      specializations: specs.length ? specs : activeDesignerProfile.specializations,
    });
  };

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-7 max-w-3xl animate-sc-fade-up">
      <header className="flex items-center gap-4">
        <Avatar
          name={activeDesignerProfile.name}
          src={activeDesignerProfile.heroImage}
          size="lg"
        />
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241C19]">
            {activeDesignerProfile.name}
          </h1>
          <p className="text-xs text-[#6E5F57]">
            {activeDesignerProfile.studioName} · {activeDesignerProfile.tier} · {activeDesignerProfile.city}
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSave}
        className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-5"
      >
        <h2 className="font-display text-2xl font-semibold text-[#241C19]">
          Pricing & availability
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Consultation fee (₹)"
            type="number"
            min={0}
            value={fee}
            onChange={(e) => setFee(e.target.value)}
          />
          <div className="space-y-1.5">
            <label htmlFor="availability-select" className="block text-xs font-medium text-[#4F423B]">
              Availability status
            </label>
            <select
              id="availability-select"
              value={availability}
              onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
              className="w-full min-h-[48px] px-4 rounded-2xl bg-[#FFFDF9] border border-[#DFD5C7] text-sm text-[#241C19] focus:outline-none focus:border-[#681E2B]"
            >
              <option value="Available Today">Available Today</option>
              <option value="This Week">This Week</option>
              <option value="By Appointment">By Appointment</option>
            </select>
          </div>
        </div>

        <label className="flex items-center gap-3 text-sm text-[#241C19] cursor-pointer min-h-[44px]">
          <input
            type="checkbox"
            checked={offersFreeIntro}
            onChange={(e) => setOffersFreeIntro(e.target.checked)}
            className="w-4 h-4 accent-[#681E2B] rounded cursor-pointer"
          />
          <span>Offer a free 15-minute intro consultation</span>
        </label>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#4F423B]">Specializations</span>
          <div className="flex flex-wrap gap-2">
            {SPECIALIZATIONS.map((spec) => {
              const selected = specs.includes(spec);
              return (
                <button
                  key={spec}
                  type="button"
                  onClick={() => toggleSpec(spec)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#681E2B] text-[#FAF7F2]'
                      : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
                  }`}
                >
                  {spec}
                </button>
              );
            })}
          </div>
        </div>

        <TextAreaField
          label="Studio bio"
          value={bio}
          onChange={(e) => setBio(e.target.value)}
        />

        <Button type="submit">Save Designer Settings</Button>
      </form>

      <section className="flex flex-wrap gap-3 pt-2 border-t border-[#E6DDD0]">
        <Button variant="secondary" onClick={() => switchRole('customer')}>
          <RefreshCw className="w-4 h-4" />
          <span>Switch to Customer View</span>
        </Button>
        <Button variant="outline" onClick={logout}>
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </Button>
      </section>
    </div>
  );
}
