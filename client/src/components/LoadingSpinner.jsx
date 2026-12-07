import { Sprout } from 'lucide-react';

export default function LoadingSpinner({ label = 'Loading garden data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <div className="absolute inset-0 rounded-full border-4 border-emerald-100 border-t-emerald-600 animate-spin" />
        <Sprout className="h-5 w-5 text-emerald-600" />
      </div>
      <p className="mt-3 text-sm font-medium text-slate-500">{label}</p>
    </div>
  );
}
