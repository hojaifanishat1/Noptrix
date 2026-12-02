import { LoaderCircle } from "lucide-react";

export interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({
  label = "Loading...",
  className = "",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`flex min-h-32 flex-col items-center justify-center gap-3 text-sm text-muted-foreground ${className}`}
    >
      <LoaderCircle
        aria-hidden="true"
        className="h-6 w-6 animate-spin text-primary motion-reduce:animate-none"
      />
      <span>{label}</span>
    </div>
  );
}
