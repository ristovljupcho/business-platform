export function LoadingScreen({ label }: { label: string }) {
  return (
    // A blocking loading status, not an interactive or dismissible dialog.
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="fixed inset-0 z-[100] grid place-items-center bg-background p-6 text-foreground"
    >
      <span
        aria-hidden="true"
        className="brand-loading text-5xl font-medium tracking-tight sm:text-7xl"
      >
        Fieldwork
      </span>
    </div>
  );
}
