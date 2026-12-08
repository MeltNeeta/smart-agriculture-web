export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white/60 px-4 py-8 text-center">
      {Icon && (
        <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Icon size={20} />
        </span>
      )}
      <p className="text-sm font-semibold text-forest">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs text-ink-soft">{description}</p>}
    </div>
  )
}
