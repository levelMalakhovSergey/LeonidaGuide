export function PageHead({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="mb-8 flex flex-col gap-3 border-b border-line pb-6 pt-2">
      <h1 className="text-[clamp(28px,4vw,44px)] font-bold">{title}</h1>
      {subtitle && <p className="max-w-[62ch] text-mist">{subtitle}</p>}
      {children}
    </header>
  );
}
