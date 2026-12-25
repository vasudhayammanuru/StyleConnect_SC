import React, { useState } from 'react';
import { ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { SPECIALIZATIONS } from '../../data/seed';
import { createPortfolioEntry, readFileAsDataUrl } from '../../services/designerService';
import type { Specialization } from '../../types/models';
import {
  BottomSheet,
  Button,
  EmptyState,
  InputField,
  SafeImage,
  TextAreaField,
} from '../ui/primitives';

const PALETTE_PRESETS: Array<{ label: string; colors: string[] }> = [
  { label: 'Ivory & Burgundy', colors: ['#FAF7F2', '#B57878', '#681E2B'] },
  { label: 'Champagne Gold', colors: ['#F7F0E4', '#D4B07A', '#7A5428'] },
  { label: 'Blush Rose', colors: ['#FDF4F2', '#D9A7A2', '#9E5858'] },
  { label: 'Sage & Pearl', colors: ['#F3F5F0', '#A3B5A1', '#495E4B'] },
  { label: 'Midnight Plum', colors: ['#F2ECF0', '#8C627A', '#3D1E32'] },
];

export function DesignerPortfolio() {
  const { activeDesignerProfile, addPortfolioItem, deletePortfolioItem } = useApp();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Specialization>('Ethnic Wear');
  const [description, setDescription] = useState('');
  const [estimatedRange, setEstimatedRange] = useState('₹18,000 – ₹28,000');
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setPreviewUrl(dataUrl);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    } finally {
      e.target.value = '';
    }
  };

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setEstimatedRange('₹18,000 – ₹28,000');
    setPaletteIndex(0);
    setPreviewUrl(undefined);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please give this portfolio piece a title.');
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const item = createPortfolioEntry({
        title,
        category,
        description: description || 'Custom tailored look from our latest seasonal collection.',
        estimatedRange,
        imageUrl: previewUrl,
        palette: PALETTE_PRESETS[paletteIndex]?.colors ?? ['#FAF7F2', '#B57878', '#681E2B'],
      });
      await addPortfolioItem(activeDesignerProfile.id, item);
      resetForm();
      setUploadOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish this design. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (itemId: string) => {
    setDeletingId(itemId);
    try {
      await deletePortfolioItem(activeDesignerProfile.id, itemId);
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-6 animate-sc-fade-up">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19]">
            Portfolio
          </h1>
          <p className="text-sm text-[#6E5F57] mt-0.5">
            {activeDesignerProfile.portfolio.length}{' '}
            {activeDesignerProfile.portfolio.length === 1 ? 'curated piece' : 'curated pieces'}{' '}
            visible to customers.
          </p>
        </div>
        <Button size="sm" onClick={() => setUploadOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>Add Look</span>
        </Button>
      </header>

      {activeDesignerProfile.portfolio.length === 0 ? (
        <EmptyState
          icon={<ImagePlus className="w-6 h-6" />}
          title="Showcase your first design"
          description="Upload photographs of your outfits, draping, or styling concepts so customers can discover your aesthetic."
          actionLabel="Upload First Look"
          onAction={() => setUploadOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {activeDesignerProfile.portfolio.map((item) => {
            const isConfirming = confirmDeleteId === item.id;
            const isDeleting = deletingId === item.id;
            return (
              <article
                key={item.id}
                className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[#E8DFD3] overflow-hidden">
                  <SafeImage
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover"
                    fallbackTitle={item.title}
                    fallbackSubtitle={item.category}
                    fallbackGradient={activeDesignerProfile.accentGradient}
                  />
                  {!isConfirming ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="absolute top-3 right-3 min-w-[38px] min-h-[38px] rounded-full bg-[#FAF7F2]/90 backdrop-blur-sm text-[#6E5F57] hover:text-[#9B2C2C] flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="absolute inset-x-3 top-3 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={isDeleting}
                        className="min-h-[34px] px-3 rounded-xl bg-[#FAF7F2]/95 text-xs font-medium text-[#4F423B] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={isDeleting}
                        className="min-h-[34px] px-3 rounded-xl bg-[#9B2C2C] text-xs font-medium text-[#FAF7F2] disabled:opacity-60 cursor-pointer"
                      >
                        {isDeleting ? 'Removing…' : 'Remove'}
                      </button>
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <p className="text-[11px] text-[#6E5F57]">
                      {item.category} · {item.year}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#241C19] leading-snug">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#4F423B] leading-relaxed">{item.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-2.5">
                    <div className="flex gap-1.5">
                      {item.palette.map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-4 rounded-full border border-[#DFD5C7]"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-[#681E2B] tabular-nums">
                      {item.estimatedRange}
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <BottomSheet
        open={uploadOpen}
        onClose={() => {
          if (!isSaving) setUploadOpen(false);
        }}
        title="Upload portfolio photograph"
        subtitle="Add a finished piece or concept design to your public studio profile."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <label className="block cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="sr-only"
              />
              <div className="rounded-2xl border border-dashed border-[#CBBBA8] bg-[#F5EFE6] p-5 text-center hover:border-[#681E2B] transition-colors">
                {previewUrl ? (
                  <div className="space-y-2">
                    <img
                      src={previewUrl}
                      alt="Upload preview"
                      className="w-full h-48 object-cover rounded-xl mx-auto"
                    />
                    <p className="text-xs text-[#681E2B] font-medium">Tap to replace photo</p>
                  </div>
                ) : (
                  <div className="space-y-2 py-2">
                    <ImagePlus className="w-6 h-6 text-[#681E2B] mx-auto" />
                    <p className="text-sm font-medium text-[#241C19]">
                      Tap to choose a photograph
                    </p>
                    <p className="text-xs text-[#6E5F57]">
                      JPG, PNG, or WebP up to 12 MB (auto-compressed)
                    </p>
                  </div>
                )}
              </div>
            </label>
            {previewUrl && (
              <button
                type="button"
                onClick={() => setPreviewUrl(undefined)}
                aria-label="Remove selected photo"
                className="absolute top-3 right-3 min-w-[34px] min-h-[34px] rounded-full bg-[#241C19]/70 text-[#FAF7F2] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <InputField
            label="Title"
            placeholder="e.g. Ivory Chanderi Saree Edit"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#4F423B]">Category</span>
            <div className="flex flex-wrap gap-2">
              {SPECIALIZATIONS.map((spec) => (
                <button
                  key={spec}
                  type="button"
                  onClick={() => setCategory(spec)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-medium cursor-pointer whitespace-nowrap ${
                    category === spec
                      ? 'bg-[#681E2B] text-[#FAF7F2]'
                      : 'bg-[#F2ECE3] text-[#4F423B]'
                  }`}
                >
                  {spec}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[#4F423B]">Colour palette</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PALETTE_PRESETS.map((preset, idx) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setPaletteIndex(idx)}
                  className={`flex items-center justify-between gap-2 min-h-[40px] px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                    paletteIndex === idx
                      ? 'border-[#681E2B] bg-[#F5EFE6] text-[#241C19]'
                      : 'border-[#E6DDD0] bg-[#FFFDF9] text-[#4F423B]'
                  }`}
                >
                  <span className="truncate">{preset.label}</span>
                  <span className="flex gap-1 shrink-0">
                    {preset.colors.map((hex) => (
                      <span
                        key={hex}
                        className="w-3.5 h-3.5 rounded-full border border-[#DFD5C7]"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <InputField
            label="Estimated outfit range"
            value={estimatedRange}
            onChange={(e) => setEstimatedRange(e.target.value)}
          />

          <TextAreaField
            label="Description"
            placeholder="Share fabric notes, occasion fit, and tailoring highlights…"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          {error && <p className="text-xs text-[#9B2C2C]">{error}</p>}

          <Button type="submit" fullWidth size="lg" disabled={isSaving}>
            {isSaving ? 'Publishing…' : 'Publish to Portfolio'}
          </Button>
        </form>
      </BottomSheet>
    </div>
  );
}
