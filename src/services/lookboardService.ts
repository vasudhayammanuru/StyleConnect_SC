import type { Lookboard, ModificationRequest } from '../types/models';

export function createModificationRequest(
  customerName: string,
  section: string,
  note: string
): ModificationRequest {
  return {
    id: `mod-${Date.now()}`,
    customerName,
    section,
    note: note.trim(),
    createdAt: 'Just now',
    status: 'open',
  };
}

export function formatBudgetRange(lookboard: Lookboard): string {
  const fmt = (val: number) =>
    val.toLocaleString('en-IN', {
      style: 'currency',
      currency: lookboard.estimatedBudget.currency || 'INR',
      maximumFractionDigits: 0,
    });
  return `${fmt(lookboard.estimatedBudget.min)} – ${fmt(lookboard.estimatedBudget.max)}`;
}
