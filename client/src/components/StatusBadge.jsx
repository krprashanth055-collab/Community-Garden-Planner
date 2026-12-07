const BADGE_STYLES = {
  // Task statuses
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  'In Progress': 'bg-sky-50 text-sky-700 border-sky-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Overdue: 'bg-rose-50 text-rose-700 border-rose-200',

  // Priorities
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  High: 'bg-rose-50 text-rose-700 border-rose-200',

  // Plot statuses
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'In Use': 'bg-teal-50 text-teal-700 border-teal-200',
  Fallow: 'bg-amber-50 text-amber-700 border-amber-200',
  Maintenance: 'bg-slate-100 text-slate-700 border-slate-200',

  // Growth statuses
  Seedling: 'bg-lime-50 text-lime-700 border-lime-200',
  Growing: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Flowering: 'bg-pink-50 text-pink-700 border-pink-200',
  Fruiting: 'bg-orange-50 text-orange-700 border-orange-200',
  'Ready to Harvest': 'bg-amber-50 text-amber-700 border-amber-200',
  Harvested: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ value, className = '' }) {
  const style = BADGE_STYLES[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style} ${className}`}
    >
      {value}
    </span>
  );
}
