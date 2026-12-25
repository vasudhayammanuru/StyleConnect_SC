import type { Consultation, ConsultationBrief, ConsultationType, Designer, UserProfile } from '../types/models';

export interface CreateConsultationInput {
  customer: UserProfile;
  designer: Designer;
  type: ConsultationType;
  brief: ConsultationBrief;
}

export function validateConsultationBrief(brief: ConsultationBrief): string | null {
  if (!brief.occasion.trim()) {
    return 'Please describe the occasion or styling goal.';
  }
  if (!brief.budgetRange.trim()) {
    return 'Please select an approximate budget range.';
  }
  if (!brief.preferredDate.trim()) {
    return 'Please choose a preferred consultation date.';
  }
  if (!brief.preferredSlot.trim()) {
    return 'Please pick an available time slot.';
  }
  return null;
}

export function createConsultation(input: CreateConsultationInput): Consultation {
  return {
    id: `con-${Date.now()}`,
    customerId: input.customer.id,
    customerName: input.customer.name,
    designerId: input.designer.id,
    designerName: input.designer.name,
    designerStudio: input.designer.studioName,
    type: input.type,
    fee: input.type === 'Free Intro' ? 0 : input.designer.consultationFee,
    status: 'pending',
    createdAt: 'Just now',
    brief: input.brief,
  };
}
