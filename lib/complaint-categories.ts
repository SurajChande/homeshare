import type { ComplaintCategory } from './types';

export const COMPLAINT_CATEGORIES: { id: ComplaintCategory; label: string }[] = [
  { id: 'water', label: 'Water' },
  { id: 'plumbing', label: 'Plumbing' },
  { id: 'drainage', label: 'Drainage' },
  { id: 'electricity', label: 'Electricity' },
  { id: 'cleanliness', label: 'Cleanliness' },
  { id: 'security', label: 'Security' },
  { id: 'parking', label: 'Parking' },
  { id: 'noise', label: 'Noise' },
  { id: 'other', label: 'Other' },
];
