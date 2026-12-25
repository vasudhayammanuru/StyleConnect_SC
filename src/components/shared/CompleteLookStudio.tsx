import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  ImagePlus,
  MessageSquarePlus,
  Palette,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { HERO_IMAGES } from '../../data/seed';
import { readFileAsDataUrl } from '../../services/designerService';
import { formatBudgetRange } from '../../services/lookboardService';
import type { Consultation, Lookboard } from '../../types/models';
import {
  BackButton,
  BottomSheet,
  Button,
  InputField,
  SafeImage,
  TextAreaField,
} from '../ui/primitives';

interface CompleteLookStudioProps {
  initialLookboardId?: string | null;
  targetConsultation?: Consultation | null;
  onClose: () => void;
  onShareLookboard?: (lookboard: Lookboard) => Promise<void>;
}

const MODIFICATION_SECTIONS = [
  'Main outfit',
  'Fabric suggestions',
  'Colour palette',
  'Jewellery',
  'Footwear',
  'Hairstyle',
  'Makeup',
  'Estimated budget',
];

const COLOR_PRESETS: Array<{ label: string; palette: Array<{ name: string; hex: string }> }> = [
  {
    label: 'Ivory & Burgundy',
    palette: [
      { name: 'Warm Ivory', hex: '#FAF7F2' },
      { name: 'Dusty Rose', hex: '#B57878' },
      { name: 'Deep Burgundy', hex: '#681E2B' },
    ],
  },
  {
    label: 'Champagne & Gold',
    palette: [
      { name: 'Champagne', hex: '#F7F0E4' },
      { name: 'Antique Gold', hex: '#C7A064' },
      { name: 'Warm Bronze', hex: '#7A5428' },
    ],
  },
  {
    label: 'Blush & Sage',
    palette: [
      { name: 'Petal Blush', hex: '#F7DFDA' },
      { name: 'Dusty Mauve', hex: '#B4888C' },
      { name: 'Soft Sage', hex: '#8FA38E' },
    ],
  },
  {
    label: 'Emerald & Pearl',
    palette: [
      { name: 'Pearl White', hex: '#F8F6F2' },
      { name: 'Mint Mist', hex: '#B9CFC4' },
      { name: 'Royal Emerald', hex: '#1F5C4A' },
    ],
  },
];

interface ClientOption {
  key: string;
  customerId: string;
  customerName: string;
  consultationId?: string;
  occasion?: string;
  label: string;
}

export function CompleteLookStudio({
  initialLookboardId,
  targetConsultation,
  onClose,
  onShareLookboard,
}: CompleteLookStudioProps) {
  const {
    state,
    activeDesignerProfile,
    saveLookboard,
    requestLookboardModification,
    approveLookboard,
    addressModificationRequest,
  } = useApp();

  const role = state.currentUser?.role ?? 'customer';
  const [selectedId, setSelectedId] = useState<string>(
    initialLookboardId ?? state.lookboards[0]?.id ?? ''
  );
  const [modSheetOpen, setModSheetOpen] = useState(false);
  const [modSection, setModSection] = useState(MODIFICATION_SECTIONS[0]);
  const [modNote, setModNote] = useState('');
  const [modError, setModError] = useState<string | null>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState<Lookboard | null>(null);
  const [fabricsDraft, setFabricsDraft] = useState('');
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [autoOpenedForConId, setAutoOpenedForConId] = useState<string | null>(null);

  const clientOptions = useMemo<ClientOption[]>(() => {
    const opts: ClientOption[] = [];
    const seenKeys = new Set<string>();
    for (const c of state.consultations) {
      const key = `con:${c.id}`;
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        opts.push({
          key,
          customerId: c.customerId,
          customerName: c.customerName,
          consultationId: c.id,
          occasion: c.brief.occasion,
          label: `${c.customerName} — ${c.brief.occasion}`,
        });
      }
    }
    for (const t of state.threads) {
      const hasCustomer = opts.some((o) => o.customerId === t.customerId);
      if (!hasCustomer) {
        opts.push({
          key: `cust:${t.customerId}`,
          customerId: t.customerId,
          customerName: t.customerName,
          label: `${t.customerName} (Chat client)`,
        });
      }
    }
    if (opts.length === 0) {
      opts.push({
        key: 'cust:cust-demo',
        customerId: 'cust-demo',
        customerName: 'Priya Sharma',
        label: 'Priya Sharma (Demo client)',
      });
    }
    return opts;
  }, [state.consultations, state.threads]);

  useEffect(() => {
    if (initialLookboardId && state.lookboards.some((lb) => lb.id === initialLookboardId)) {
      setSelectedId(initialLookboardId);
    } else if (!state.lookboards.some((lb) => lb.id === selectedId) && state.lookboards[0]) {
      setSelectedId(state.lookboards[0].id);
    }
  }, [initialLookboardId, state.lookboards, selectedId]);

  const buildNewBoard = (consultation?: Consultation | null): Lookboard => {
    const fallbackClient = clientOptions[0];
    const customerId = consultation?.customerId ?? fallbackClient?.customerId ?? 'cust-demo';
    const customerName = consultation?.customerName ?? fallbackClient?.customerName ?? 'Priya Sharma';
    const occasion = consultation?.brief.occasion ?? '';
    return {
      id: `lb-${Date.now()}`,
      title: occasion ? `${occasion} Lookboard` : '',
      occasion,
      customerId,
      customerName,
      consultationId: consultation?.id ?? fallbackClient?.consultationId,
      designerId: activeDesignerProfile.id,
      designerName: activeDesignerProfile.name,
      createdAt: 'Today',
      status: 'shared',
      mainOutfit: {
        name: '',
        silhouette: '',
        notes: consultation?.brief.inspirationNotes ?? '',
        imageUrl: HERO_IMAGES.lookboardMain,
      },
      designInspiration: consultation?.brief.inspirationNotes ?? '',
      fabricSuggestions: ['Pure mulberry silk', 'Sheer ivory organza'],
      colorPalette: COLOR_PRESETS[0].palette,
      jewellery: '',
      footwear: '',
      hairstyle: '',
      makeup: '',
      estimatedBudget: {
        min: 18000,
        max: 26000,
        currency: 'INR',
        breakdown: 'Outfit & tailoring · Jewellery · Footwear & beauty',
      },
      detailImageUrl: HERO_IMAGES.lookboardAccessories,
      modificationRequests: [],
    };
  };

  useEffect(() => {
    if (
      role === 'designer' &&
      !initialLookboardId &&
      targetConsultation &&
      autoOpenedForConId !== targetConsultation.id
    ) {
      const board = buildNewBoard(targetConsultation);
      setEditingBoard(board);
      setFabricsDraft(board.fabricSuggestions.join('\n'));
      setEditorError(null);
      setEditorOpen(true);
      setAutoOpenedForConId(targetConsultation.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, initialLookboardId, targetConsultation?.id]);

  const selectedLookboard =
    state.lookboards.find((lb) => lb.id === selectedId) ?? state.lookboards[0] ?? null;

  const openNewBoardEditor = () => {
    const board = buildNewBoard(targetConsultation);
    setEditingBoard(board);
    setFabricsDraft(board.fabricSuggestions.join('\n'));
    setEditorError(null);
    setEditorOpen(true);
  };

  const openEditExisting = (lb: Lookboard) => {
    setEditingBoard({
      ...lb,
      mainOutfit: { ...lb.mainOutfit },
      estimatedBudget: { ...lb.estimatedBudget },
      colorPalette: lb.colorPalette.map((s) => ({ ...s })),
      fabricSuggestions: [...lb.fabricSuggestions],
    });
    setFabricsDraft(lb.fabricSuggestions.join('\n'));
    setEditorError(null);
    setEditorOpen(true);
  };

  const handlePhotoUpload = async (
    target: 'main' | 'detail',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !editingBoard) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (target === 'main') {
        setEditingBoard({
          ...editingBoard,
          mainOutfit: { ...editingBoard.mainOutfit, imageUrl: dataUrl },
        });
      } else {
        setEditingBoard({
          ...editingBoard,
          detailImageUrl: dataUrl,
        });
      }
      setEditorError(null);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Could not load photograph.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSelectClient = (key: string) => {
    if (!editingBoard) return;
    const match = clientOptions.find((o) => o.key === key);
    if (!match) return;
    setEditingBoard({
      ...editingBoard,
      customerId: match.customerId,
      customerName: match.customerName,
      consultationId: match.consultationId,
      occasion: editingBoard.occasion || match.occasion || '',
    });
  };

  const handleSubmitModification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLookboard) return;
    if (!modNote.trim()) {
      setModError('Please describe the change you would like.');
      return;
    }
    await requestLookboardModification(selectedLookboard.id, modSection, modNote);
    setModNote('');
    setModError(null);
    setModSheetOpen(false);
  };

  const handleSaveEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBoard) return;
    if (!editingBoard.title.trim() || !editingBoard.mainOutfit.name.trim()) {
      setEditorError('Please enter both a lookboard title and a main outfit name.');
      return;
    }
    const parsedFabrics = fabricsDraft
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    setIsSaving(true);
    setEditorError(null);
    try {
      const saved = await saveLookboard({
        ...editingBoard,
        fabricSuggestions: parsedFabrics.length
          ? parsedFabrics
          : editingBoard.fabricSuggestions,
      });
      setSelectedId(saved.id);
      setEditorOpen(false);
      setEditingBoard(null);
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : 'Could not save lookboard. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleShareClick = async () => {
    if (!selectedLookboard || !onShareLookboard || isSharing) return;
    setIsSharing(true);
    try {
      await onShareLookboard(selectedLookboard);
    } finally {
      setIsSharing(false);
    }
  };

  const statusLabels: Record<Lookboard['status'], string> = {
    draft: 'Draft',
    shared: 'Shared with client',
    revision_requested: 'Revision requested',
    approved: 'Approved',
  };

  const selectedClientKey = editingBoard?.consultationId
    ? `con:${editingBoard.consultationId}`
    : clientOptions.find((o) => o.customerId === editingBoard?.customerId)?.key ??
      clientOptions[0]?.key ??
      '';

  return (
    <div className="min-h-screen bg-[#FAF7F2] pb-24">
      {/* Top sticky studio header */}
      <header className="sticky top-0 z-30 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E6DDD0]">
        <div className="max-w-5xl mx-auto px-5 h-[58px] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BackButton onClick={onClose} label="Back" />
            <span className="h-4 w-px bg-[#DFD5C7] hidden sm:inline-block" />
            <span className="font-display text-xl font-semibold text-[#241C19] truncate">
              Complete Look Studio
            </span>
          </div>
          {role === 'designer' && (
            <Button size="sm" onClick={openNewBoardEditor}>
              <Plus className="w-4 h-4" />
              <span>New Board</span>
            </Button>
          )}
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-5 py-6 space-y-6 animate-sc-fade-up">
        {/* Horizontal lookboard switcher */}
        {state.lookboards.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {state.lookboards.map((lb) => {
              const active = selectedLookboard?.id === lb.id;
              return (
                <button
                  key={lb.id}
                  type="button"
                  onClick={() => setSelectedId(lb.id)}
                  className={`min-h-[42px] px-4 rounded-2xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#681E2B] text-[#FAF7F2]'
                      : 'bg-[#F2ECE3] text-[#4F423B] hover:bg-[#E8DFD3]'
                  }`}
                >
                  {lb.title}
                </button>
              );
            })}
          </div>
        )}

        {selectedLookboard ? (
          <div className="space-y-8">
            {/* Editorial Lookboard Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-6 lg:gap-8 items-stretch">
              <div className="rounded-3xl overflow-hidden bg-[#E8DFD3] aspect-[4/5] lg:aspect-auto lg:min-h-[420px]">
                <SafeImage
                  src={selectedLookboard.mainOutfit.imageUrl}
                  alt={selectedLookboard.mainOutfit.name}
                  className="w-full h-full object-cover"
                  fallbackTitle={selectedLookboard.title}
                  fallbackSubtitle={selectedLookboard.occasion}
                />
              </div>

              <div className="flex flex-col justify-between bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 sm:p-8 space-y-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E5F57]">
                    <span>{selectedLookboard.occasion}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {role === 'designer'
                        ? `For ${selectedLookboard.customerName}`
                        : `By ${selectedLookboard.designerName}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#681E2B]">
                      {statusLabels[selectedLookboard.status]}
                    </span>
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#241C19] leading-tight">
                    {selectedLookboard.title}
                  </h1>

                  <div className="pt-2">
                    <p className="text-xs font-medium text-[#85756C]">Main outfit</p>
                    <p className="text-base font-semibold text-[#241C19] mt-0.5">
                      {selectedLookboard.mainOutfit.name}
                    </p>
                    <p className="text-sm text-[#4F423B] leading-relaxed mt-1.5">
                      {selectedLookboard.mainOutfit.silhouette}
                    </p>
                    {selectedLookboard.mainOutfit.notes && (
                      <p className="text-xs text-[#6E5F57] leading-relaxed mt-2">
                        {selectedLookboard.mainOutfit.notes}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-[#EFE7DC]">
                    <p className="text-xs font-medium text-[#85756C]">Estimated budget</p>
                    <p className="font-display text-3xl font-semibold text-[#681E2B] tabular-nums mt-0.5">
                      {formatBudgetRange(selectedLookboard)}
                    </p>
                    <p className="text-xs text-[#6E5F57] mt-1">
                      {selectedLookboard.estimatedBudget.breakdown}
                    </p>
                  </div>
                </div>

                {/* Role-aware actions */}
                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  {role === 'customer' ? (
                    <>
                      <Button
                        fullWidth
                        onClick={() => approveLookboard(selectedLookboard.id)}
                        disabled={selectedLookboard.status === 'approved'}
                      >
                        <Check className="w-4 h-4" />
                        <span>
                          {selectedLookboard.status === 'approved'
                            ? 'Look Approved'
                            : 'Approve Look'}
                        </span>
                      </Button>
                      <Button
                        fullWidth
                        variant="secondary"
                        onClick={() => setModSheetOpen(true)}
                      >
                        <MessageSquarePlus className="w-4 h-4" />
                        <span>Request Changes</span>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button fullWidth onClick={() => openEditExisting(selectedLookboard)}>
                        <Edit3 className="w-4 h-4" />
                        <span>Edit Lookboard</span>
                      </Button>
                      {onShareLookboard && (
                        <Button
                          fullWidth
                          variant="secondary"
                          onClick={handleShareClick}
                          disabled={isSharing}
                        >
                          <Send className="w-4 h-4" />
                          <span>{isSharing ? 'Sharing…' : 'Share in Chat'}</span>
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </section>

            {/* Colour palette & Inspiration */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#241C19]">
                  Design inspiration
                </h2>
                <p className="text-sm text-[#4F423B] leading-relaxed">
                  {selectedLookboard.designInspiration}
                </p>
              </div>

              <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#241C19]">
                  Colour combinations
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {selectedLookboard.colorPalette.map((swatch) => (
                    <div key={swatch.hex + swatch.name} className="space-y-1.5">
                      <div
                        className="h-16 rounded-2xl border border-[#E6DDD0]"
                        style={{ backgroundColor: swatch.hex }}
                        aria-label={swatch.name}
                      />
                      <p className="text-xs font-medium text-[#241C19] leading-tight">
                        {swatch.name}
                      </p>
                      <p className="text-[11px] text-[#85756C] tabular-nums">{swatch.hex}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Fabrics + Styling Detail Photography */}
            <section className="grid grid-cols-1 md:grid-cols-[1fr_1.1fr] gap-6 items-stretch">
              <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-[#241C19]">
                  Fabric suggestions
                </h2>
                <ul className="space-y-3 text-sm text-[#4F423B] leading-relaxed">
                  {selectedLookboard.fabricSuggestions.map((fab, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 pb-3 border-b border-[#F2ECE3] last:border-0 last:pb-0"
                    >
                      <span className="font-display text-base font-semibold text-[#B57878] tabular-nums">
                        0{idx + 1}
                      </span>
                      <span>{fab}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl overflow-hidden bg-[#E8DFD3] aspect-[4/3] md:aspect-auto">
                <SafeImage
                  src={selectedLookboard.detailImageUrl}
                  alt="Curated jewellery, footwear, fabric swatch and makeup styling flat-lay"
                  className="w-full h-full object-cover"
                  fallbackTitle="Accessories & Beauty Pairing"
                />
              </div>
            </section>

            {/* Jewellery, Footwear, Hairstyle, Makeup */}
            <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Jewellery', value: selectedLookboard.jewellery },
                { label: 'Footwear', value: selectedLookboard.footwear },
                { label: 'Hairstyle inspiration', value: selectedLookboard.hairstyle },
                { label: 'Makeup inspiration', value: selectedLookboard.makeup },
              ].map((block) => (
                <div
                  key={block.label}
                  className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-2"
                >
                  <h3 className="font-display text-2xl font-semibold text-[#241C19]">
                    {block.label}
                  </h3>
                  <p className="text-sm text-[#4F423B] leading-relaxed">{block.value}</p>
                </div>
              ))}
            </section>

            {/* Modification requests trail */}
            {selectedLookboard.modificationRequests.length > 0 && (
              <section className="bg-[#F5EFE6] rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-display text-2xl font-semibold text-[#241C19]">
                    Requested modifications
                  </h2>
                  <span className="text-xs text-[#6E5F57] tabular-nums">
                    {selectedLookboard.modificationRequests.length} items
                  </span>
                </div>
                <div className="space-y-3">
                  {selectedLookboard.modificationRequests.map((mod) => (
                    <div
                      key={mod.id}
                      className="bg-[#FFFDF9] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-[#6E5F57]">
                          <span className="font-semibold text-[#241C19]">{mod.section}</span>
                          <span aria-hidden="true">·</span>
                          <span>{mod.createdAt}</span>
                          <span aria-hidden="true">·</span>
                          <span className={mod.status === 'addressed' ? 'text-[#2D6A4F]' : 'text-[#681E2B]'}>
                            {mod.status === 'addressed' ? 'Addressed' : 'Open'}
                          </span>
                        </div>
                        <p className="text-sm text-[#4F423B]">{mod.note}</p>
                      </div>
                      {role === 'designer' && mod.status === 'open' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => addressModificationRequest(selectedLookboard.id, mod.id)}
                        >
                          Mark Addressed
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-10 text-center space-y-3">
            <Palette className="w-7 h-7 text-[#B57878] mx-auto" />
            <p className="font-display text-2xl font-semibold text-[#241C19]">
              No lookboards created yet
            </p>
            <p className="text-sm text-[#6E5F57]">
              Designers can prepare complete outfit recommendations here.
            </p>
            {role === 'designer' && (
              <div className="pt-2">
                <Button onClick={openNewBoardEditor}>
                  <Plus className="w-4 h-4" />
                  <span>Create First Lookboard</span>
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Customer Modification Request Sheet */}
      <BottomSheet
        open={modSheetOpen}
        onClose={() => setModSheetOpen(false)}
        title="Request modification"
        subtitle="Let your designer know which styling element you’d like refined."
      >
        <form onSubmit={handleSubmitModification} className="space-y-4">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#4F423B]">Section to adjust</span>
            <div className="flex flex-wrap gap-2">
              {MODIFICATION_SECTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setModSection(sec)}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    modSection === sec
                      ? 'bg-[#681E2B] text-[#FAF7F2]'
                      : 'bg-[#F2ECE3] text-[#4F423B]'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          </div>

          <TextAreaField
            label="Modification note"
            placeholder="e.g. Could we try flat embroidered juttis instead of heels, and a softer peach dupatta?"
            value={modNote}
            onChange={(e) => setModNote(e.target.value)}
            error={modError ?? undefined}
          />

          <Button type="submit" fullWidth size="lg">
            Send Request
          </Button>
        </form>
      </BottomSheet>

      {/* Designer Create / Edit Lookboard Sheet */}
      <BottomSheet
        open={editorOpen && Boolean(editingBoard)}
        onClose={() => {
          if (!isSaving) setEditorOpen(false);
        }}
        title={editingBoard && state.lookboards.some((lb) => lb.id === editingBoard.id) ? 'Edit lookboard' : 'New Complete Lookboard'}
        subtitle="Upload photos and styling details; publishing shares it directly with your client."
      >
        {editingBoard && (
          <form onSubmit={handleSaveEditor} className="space-y-4">
            {/* Target client / consultation selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#4F423B]">
                Share with client
              </label>
              <select
                value={selectedClientKey}
                onChange={(e) => handleSelectClient(e.target.value)}
                className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#FFFDF9] border border-[#DFD5C7] text-sm text-[#241C19] focus:outline-none focus:border-[#681E2B]"
              >
                {clientOptions.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Photo Uploads: Main outfit & Accessories/Detail */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#4F423B]">
                  Main outfit photo
                </span>
                <div className="relative">
                  <label className="block cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload('main', e)}
                      className="sr-only"
                    />
                    <div className="rounded-2xl border border-dashed border-[#CBBBA8] bg-[#F5EFE6] p-2.5 text-center hover:border-[#681E2B] transition-colors">
                      {editingBoard.mainOutfit.imageUrl ? (
                        <div className="space-y-1.5">
                          <img
                            src={editingBoard.mainOutfit.imageUrl}
                            alt="Main outfit preview"
                            className="w-full h-32 object-cover rounded-xl"
                          />
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#681E2B]">
                            <ImagePlus className="w-3.5 h-3.5" />
                            Change photo
                          </span>
                        </div>
                      ) : (
                        <div className="py-6 space-y-1">
                          <ImagePlus className="w-5 h-5 text-[#681E2B] mx-auto" />
                          <p className="text-xs text-[#241C19] font-medium">Upload photo</p>
                        </div>
                      )}
                    </div>
                  </label>
                  {editingBoard.mainOutfit.imageUrl &&
                    editingBoard.mainOutfit.imageUrl.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingBoard({
                            ...editingBoard,
                            mainOutfit: {
                              ...editingBoard.mainOutfit,
                              imageUrl: HERO_IMAGES.lookboardMain,
                            },
                          })
                        }
                        aria-label="Reset main outfit photo"
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#241C19]/75 text-[#FAF7F2] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#4F423B]">
                  Accessories &amp; styling photo
                </span>
                <div className="relative">
                  <label className="block cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload('detail', e)}
                      className="sr-only"
                    />
                    <div className="rounded-2xl border border-dashed border-[#CBBBA8] bg-[#F5EFE6] p-2.5 text-center hover:border-[#681E2B] transition-colors">
                      {editingBoard.detailImageUrl ? (
                        <div className="space-y-1.5">
                          <img
                            src={editingBoard.detailImageUrl}
                            alt="Styling detail preview"
                            className="w-full h-32 object-cover rounded-xl"
                          />
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#681E2B]">
                            <ImagePlus className="w-3.5 h-3.5" />
                            Change photo
                          </span>
                        </div>
                      ) : (
                        <div className="py-6 space-y-1">
                          <ImagePlus className="w-5 h-5 text-[#681E2B] mx-auto" />
                          <p className="text-xs text-[#241C19] font-medium">Upload photo</p>
                        </div>
                      )}
                    </div>
                  </label>
                  {editingBoard.detailImageUrl &&
                    editingBoard.detailImageUrl.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingBoard({
                            ...editingBoard,
                            detailImageUrl: HERO_IMAGES.lookboardAccessories,
                          })
                        }
                        aria-label="Reset accessories photo"
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-[#241C19]/75 text-[#FAF7F2] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                </div>
              </div>
            </div>

            <InputField
              label="Lookboard title"
              placeholder="e.g. Pastel Haldi Edit"
              value={editingBoard.title}
              onChange={(e) => setEditingBoard({ ...editingBoard, title: e.target.value })}
              required
            />
            <InputField
              label="Occasion"
              placeholder="e.g. Daytime Garden Ceremony"
              value={editingBoard.occasion}
              onChange={(e) => setEditingBoard({ ...editingBoard, occasion: e.target.value })}
              required
            />
            <InputField
              label="Main outfit name"
              placeholder="e.g. Ivory Organza Sharara Set"
              value={editingBoard.mainOutfit.name}
              onChange={(e) =>
                setEditingBoard({
                  ...editingBoard,
                  mainOutfit: { ...editingBoard.mainOutfit, name: e.target.value },
                })
              }
              required
            />
            <TextAreaField
              label="Outfit silhouette & tailoring notes"
              value={editingBoard.mainOutfit.silhouette}
              onChange={(e) =>
                setEditingBoard({
                  ...editingBoard,
                  mainOutfit: { ...editingBoard.mainOutfit, silhouette: e.target.value },
                })
              }
            />
            <TextAreaField
              label="Design inspiration"
              value={editingBoard.designInspiration}
              onChange={(e) =>
                setEditingBoard({ ...editingBoard, designInspiration: e.target.value })
              }
            />
            <TextAreaField
              label="Fabric suggestions (one per line or comma-separated)"
              placeholder="Pure mulberry silk&#10;Sheer ivory organza"
              value={fabricsDraft}
              onChange={(e) => setFabricsDraft(e.target.value)}
            />

            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-[#4F423B]">Colour palette</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {COLOR_PRESETS.map((preset) => {
                  const active =
                    editingBoard.colorPalette[2]?.hex === preset.palette[2]?.hex &&
                    editingBoard.colorPalette[0]?.hex === preset.palette[0]?.hex;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() =>
                        setEditingBoard({ ...editingBoard, colorPalette: preset.palette })
                      }
                      className={`flex items-center justify-between gap-2 min-h-[40px] px-3 rounded-xl border text-xs font-medium cursor-pointer transition-colors ${
                        active
                          ? 'border-[#681E2B] bg-[#F5EFE6] text-[#241C19]'
                          : 'border-[#E6DDD0] bg-[#FFFDF9] text-[#4F423B]'
                      }`}
                    >
                      <span className="truncate">{preset.label}</span>
                      <span className="flex gap-1 shrink-0">
                        {preset.palette.map((s) => (
                          <span
                            key={s.hex}
                            className="w-3.5 h-3.5 rounded-full border border-[#DFD5C7]"
                            style={{ backgroundColor: s.hex }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <InputField
              label="Jewellery suggestion"
              value={editingBoard.jewellery}
              onChange={(e) => setEditingBoard({ ...editingBoard, jewellery: e.target.value })}
            />
            <InputField
              label="Footwear suggestion"
              value={editingBoard.footwear}
              onChange={(e) => setEditingBoard({ ...editingBoard, footwear: e.target.value })}
            />
            <InputField
              label="Hairstyle inspiration"
              value={editingBoard.hairstyle}
              onChange={(e) => setEditingBoard({ ...editingBoard, hairstyle: e.target.value })}
            />
            <InputField
              label="Makeup inspiration"
              value={editingBoard.makeup}
              onChange={(e) => setEditingBoard({ ...editingBoard, makeup: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <InputField
                label="Min budget (₹)"
                type="number"
                value={editingBoard.estimatedBudget.min}
                onChange={(e) =>
                  setEditingBoard({
                    ...editingBoard,
                    estimatedBudget: {
                      ...editingBoard.estimatedBudget,
                      min: Number(e.target.value) || 0,
                    },
                  })
                }
              />
              <InputField
                label="Max budget (₹)"
                type="number"
                value={editingBoard.estimatedBudget.max}
                onChange={(e) =>
                  setEditingBoard({
                    ...editingBoard,
                    estimatedBudget: {
                      ...editingBoard.estimatedBudget,
                      max: Number(e.target.value) || 0,
                    },
                  })
                }
              />
            </div>
            <InputField
              label="Budget breakdown"
              placeholder="Outfit & tailoring · Jewellery · Footwear & beauty"
              value={editingBoard.estimatedBudget.breakdown}
              onChange={(e) =>
                setEditingBoard({
                  ...editingBoard,
                  estimatedBudget: {
                    ...editingBoard.estimatedBudget,
                    breakdown: e.target.value,
                  },
                })
              }
            />

            {editorError && <p className="text-xs text-[#9B2C2C]">{editorError}</p>}

            <Button type="submit" fullWidth size="lg" disabled={isSaving}>
              {isSaving ? 'Publishing & Sharing…' : 'Save, Publish & Share'}
            </Button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
