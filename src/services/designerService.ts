import type { AvailabilityStatus, Designer, PortfolioItem, Specialization } from '../types/models';

export interface DesignerFilterOptions {
  query: string;
  specialization: Specialization | 'All';
  priceBand: 'All' | 'Free' | 'Under ₹500' | '₹500+';
  availability: AvailabilityStatus | 'All';
}

export function filterDesigners(designers: Designer[], filters: DesignerFilterOptions): Designer[] {
  const q = filters.query.trim().toLowerCase();

  return designers.filter((designer) => {
    const matchesQuery =
      !q ||
      designer.name.toLowerCase().includes(q) ||
      designer.studioName.toLowerCase().includes(q) ||
      designer.city.toLowerCase().includes(q) ||
      designer.specializations.some((spec) => spec.toLowerCase().includes(q));

    const matchesSpec =
      filters.specialization === 'All' || designer.specializations.includes(filters.specialization);

    const matchesAvailability =
      filters.availability === 'All' || designer.availability === filters.availability;

    const matchesPrice =
      filters.priceBand === 'All' ||
      (filters.priceBand === 'Free' && (designer.consultationFee === 0 || designer.offersFreeIntro)) ||
      (filters.priceBand === 'Under ₹500' && designer.consultationFee <= 500) ||
      (filters.priceBand === '₹500+' && designer.consultationFee > 500);

    return matchesQuery && matchesSpec && matchesAvailability && matchesPrice;
  });
}

/**
 * Reads and gently resizes uploaded photos (max 1400px JPEG) so phone camera
 * images stay crisp while uploading reliably. Replace with Supabase Storage
 * upload when connecting a hosted bucket.
 */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      reject(new Error('Image size must be under 12 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const rawUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => resolve(rawUrl);
      img.onload = () => {
        const maxSide = 1400;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        try {
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.84));
        } catch {
          resolve(rawUrl);
        }
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function createPortfolioEntry(input: {
  title: string;
  category: Specialization;
  description: string;
  estimatedRange: string;
  imageUrl?: string;
  palette: string[];
}): PortfolioItem {
  return {
    id: `pf-${Date.now()}`,
    title: input.title.trim(),
    category: input.category,
    description: input.description.trim(),
    estimatedRange: input.estimatedRange.trim() || '₹15,000 – ₹25,000',
    imageUrl: input.imageUrl,
    palette: input.palette.length ? input.palette : ['#B57878', '#FAF7F2', '#681E2B'],
    year: '2026',
  };
}
