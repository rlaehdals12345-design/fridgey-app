export default function PageHeader({
  title,
  description,
  leading,
  action,
}: {
  title: string;
  description?: string;
  leading?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-zinc-200 bg-white/95 px-4 py-3 backdrop-blur">
      <div className="flex items-center gap-2">
        {leading}
        <div>
          <h1 className="text-lg font-semibold text-zinc-900">{title}</h1>
          {description && (
            <p className="mt-0.5 text-sm text-zinc-500">{description}</p>
          )}
        </div>
      </div>
      {action}
    </header>
  );
}
