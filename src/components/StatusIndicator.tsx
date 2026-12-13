import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export function EligibilityLabel({ status }: { status: 'Eligible' | 'Needs Verification' | 'Not Eligible' | string }) {
  if (status === 'Eligible') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        Eligible
      </span>
    );
  }
  if (status === 'Not Eligible') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
        <XCircle className="w-3.5 h-3.5 text-rose-600" />
        Not Eligible
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
      Needs Verification
    </span>
  );
}
