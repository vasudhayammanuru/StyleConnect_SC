import React, { useState } from 'react';
import { validateConsultationBrief } from '../../services/bookingService';
import type { ConsultationBrief, ConsultationType, Designer } from '../../types/models';
import { BottomSheet, Button, InputField, TextAreaField } from '../ui/primitives';

interface BookingSheetProps {
  open: boolean;
  designer: Designer | null;
  onClose: () => void;
  onConfirm: (designer: Designer, type: ConsultationType, brief: ConsultationBrief) => void;
}

const BUDGET_OPTIONS = [
  'Under ₹10,000',
  '₹10,000 – ₹20,000',
  '₹20,000 – ₹35,000',
  '₹35,000 – ₹60,000',
  '₹60,000+',
];

const COLOR_OPTIONS = [
  'Ivory',
  'Dusty Rose',
  'Burgundy',
  'Champagne',
  'Sage',
  'Midnight',
  'Soft Gold',
];

export function BookingSheet({ open, designer, onClose, onConfirm }: BookingSheetProps) {
  const [type, setType] = useState<ConsultationType>(
    designer?.offersFreeIntro ? 'Free Intro' : 'Paid Styling'
  );
  const [occasion, setOccasion] = useState('');
  const [budgetRange, setBudgetRange] = useState('₹20,000 – ₹35,000');
  const [preferredColors, setPreferredColors] = useState<string[]>(['Ivory', 'Dusty Rose']);
  const [inspirationNotes, setInspirationNotes] = useState('');
  const [preferredDate, setPreferredDate] = useState('2026-12-29');
  const [preferredSlot, setPreferredSlot] = useState(designer?.availableSlots[0] ?? '5:00 PM');
  const [error, setError] = useState<string | null>(null);

  if (!designer) return null;

  const toggleColor = (color: string) => {
    setPreferredColors((prev) =>
      prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const brief: ConsultationBrief = {
      occasion: occasion.trim(),
      budgetRange,
      preferredColors,
      inspirationNotes: inspirationNotes.trim() || 'Open to designer suggestions.',
      preferredDate,
      preferredSlot,
    };
    const validation = validateConsultationBrief(brief);
    if (validation) {
      setError(validation);
      return;
    }
    setError(null);
    onConfirm(designer, type, brief);
    setOccasion('');
    setInspirationNotes('');
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={`Book with ${designer.name}`}
      subtitle={`${designer.studioName} · ${designer.city} · ${designer.availability}`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Session type */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#4F423B]">Consultation type</span>
          <div className="grid grid-cols-2 gap-2.5">
            {designer.offersFreeIntro && (
              <button
                type="button"
                onClick={() => setType('Free Intro')}
                className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                  type === 'Free Intro'
                    ? 'border-[#681E2B] bg-[#F3E8E6]/60'
                    : 'border-[#E6DDD0] bg-[#FFFDF9]'
                }`}
              >
                <p className="text-sm font-semibold text-[#241C19]">Free Intro</p>
                <p className="text-xs text-[#6E5F57] mt-0.5 tabular-nums">15 min · ₹0</p>
              </button>
            )}
            <button
              type="button"
              onClick={() => setType('Paid Styling')}
              className={`p-3.5 rounded-2xl border text-left transition-colors cursor-pointer ${
                type === 'Paid Styling' || !designer.offersFreeIntro
                  ? 'border-[#681E2B] bg-[#F3E8E6]/60'
                  : 'border-[#E6DDD0] bg-[#FFFDF9]'
              }`}
            >
              <p className="text-sm font-semibold text-[#241C19]">Paid Styling</p>
              <p className="text-xs text-[#6E5F57] mt-0.5 tabular-nums">
                45 min · {designer.consultationFee === 0 ? 'Free' : `₹${designer.consultationFee}`}
              </p>
            </button>
          </div>
        </div>

        <InputField
          label="Occasion or styling goal"
          placeholder="e.g. Cousin’s evening reception, interview wardrobe"
          value={occasion}
          onChange={(e) => setOccasion(e.target.value)}
        />

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#4F423B]">Estimated outfit budget</span>
          <div className="flex flex-wrap gap-2">
            {BUDGET_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setBudgetRange(opt)}
                className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  budgetRange === opt
                    ? 'bg-[#681E2B] text-[#FAF7F2]'
                    : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-medium text-[#4F423B]">Preferred colours</span>
          <div className="flex flex-wrap gap-2">
            {COLOR_OPTIONS.map((color) => {
              const selected = preferredColors.includes(color);
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => toggleColor(color)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selected
                      ? 'bg-[#241C19] text-[#FAF7F2]'
                      : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
                  }`}
                >
                  {color}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="Preferred date"
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
          />
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#4F423B]">Time slot</span>
            <div className="flex flex-wrap gap-2">
              {designer.availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setPreferredSlot(slot)}
                  className={`min-h-[38px] px-3 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    preferredSlot === slot
                      ? 'bg-[#681E2B] text-[#FAF7F2]'
                      : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
                  }`}
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        </div>

        <TextAreaField
          label="Design inspiration & notes"
          placeholder="Share silhouettes, fabrics you love, comfort preferences, or jewellery you plan to wear…"
          value={inspirationNotes}
          onChange={(e) => setInspirationNotes(e.target.value)}
        />

        {error && (
          <p className="text-xs text-[#9B2C2C] bg-[#FDF2F2] border border-[#F2CCCC] rounded-xl px-3.5 py-2.5">
            {error}
          </p>
        )}

        <Button type="submit" fullWidth size="lg">
          Send Consultation Request
        </Button>
      </form>
    </BottomSheet>
  );
}
