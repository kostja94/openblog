import { cn } from "../utils";

export function BlogShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto min-w-0 w-full max-w-6xl px-4 [overflow-wrap:anywhere] sm:px-6", className)}>
      {children}
    </div>
  );
}
