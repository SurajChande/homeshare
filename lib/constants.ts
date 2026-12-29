export const BOOKING_STATUS_LABEL: Record<string, string> = {
  pending: 'Pending approval',
  approved: 'Approved — pay now',
  paid: 'Paid',
  active: 'Active rental',
  completed: 'Completed',
  declined: 'Declined',
  cancelled: 'Cancelled',
};

export const COMPLAINT_STATUS_LABEL: Record<string, string> = {
  reported: 'Reported',
  assigned: 'Assigned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  confirmed: 'Confirmed',
};

export const COMPLAINT_STATUS_STEPS = [
  'reported',
  'assigned',
  'in_progress',
  'resolved',
  'confirmed',
] as const;

export const STORAGE_BUCKET = 'listing-images';
export const COMPLAINT_IMAGE_BUCKET = 'complaint-images';
