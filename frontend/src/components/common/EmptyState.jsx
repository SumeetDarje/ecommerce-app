export default function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      {Icon && <Icon className="h-10 w-10 text-slate-400" aria-hidden="true" />}
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      {text && <p className="max-w-sm text-sm text-slate-600">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}