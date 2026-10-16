export const GRIEVANCE_STATUSES = {
  SUBMITTED: 'submitted',
  UNDER_REVIEW: 'under_review',
  RESOLVED: 'resolved',
  REJECTED: 'rejected',
  CLOSED: 'closed',
};

export const STATUS_LABELS = {
  submitted: { label: 'Submitted', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  under_review: { label: 'Under Review', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  awaiting_information: { label: 'Awaiting Info', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  in_progress: { label: 'In Progress', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  resolved: { label: 'Resolved', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  rejected: { label: 'Rejected', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  closed: { label: 'Closed', color: 'bg-slate-100 text-slate-700 border-slate-300' },
};

export const PRIORITY_LABELS = {
  low: { label: 'Low', color: 'text-slate-600 bg-slate-50 border-slate-200' },
  medium: { label: 'Medium', color: 'text-blue-700 bg-blue-50 border-blue-200' },
  high: { label: 'High', color: 'text-amber-700 bg-amber-50 border-amber-200' },
  urgent: { label: 'Urgent', color: 'text-rose-700 bg-rose-50 border-rose-200' },
};

export const CORRECTION_FIELDS = [
  { id: 'full_name', label: 'Full Name as per HSC/SSC' },
  { id: 'phone', label: 'Registered Mobile Number' },
  { id: 'email', label: 'Registered Email Address' },
  { id: 'tenth_marks', label: '10th (SSC) Marks / Percentage' },
  { id: 'twelfth_marks', label: '12th (HSC) Marks / Percentage' },
  { id: 'cet_percentile', label: 'MHT-CET Percentile' },
  { id: 'jee_percentile', label: 'JEE Main Score / Percentile' },
  { id: 'category', label: 'Admission Category (General/OBC/SC/ST/EWS)' },
];

export const MAX_FILE_SIZE_MB = 10;
export const ALLOWED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

export const STORAGE_BUCKET = 'grievance-documents';

/**
 * Sorts status history records in correct chronological sequence:
 * 1. Initial submission (old_status is null or new_status is 'submitted' with no old_status) is always first
 * 2. Logical status transition chain (e.g. from 'submitted' -> 'under_review' -> 'resolved')
 * 3. Exact timestamp comparison
 */
export function sortStatusHistory(historyList) {
  if (!historyList || historyList.length <= 1) return historyList || [];
  return [...historyList].sort((a, b) => {
    const isAInitial = !a.old_status && a.new_status === 'submitted';
    const isBInitial = !b.old_status && b.new_status === 'submitted';
    if (isAInitial && !isBInitial) return -1;
    if (!isAInitial && isBInitial) return 1;

    if (b.old_status && b.old_status === a.new_status && a.old_status !== b.new_status) {
      return -1;
    }
    if (a.old_status && a.old_status === b.new_status && b.old_status !== a.new_status) {
      return 1;
    }

    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}
