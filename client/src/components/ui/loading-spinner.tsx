import { cn } from "@/lib/utils";

interface LoadingSpinnerProps {
  className?: string;
}

export function LoadingSpinner({ className }: LoadingSpinnerProps) {
  return (
    <div className="flex space-x-1">
      <div className={cn("w-3 h-3 bg-neon-cyan rounded-full animate-bounce", className)}></div>
      <div className={cn("w-3 h-3 bg-neon-purple rounded-full animate-bounce", className)} style={{ animationDelay: '0.1s' }}></div>
      <div className={cn("w-3 h-3 bg-neon-green rounded-full animate-bounce", className)} style={{ animationDelay: '0.2s' }}></div>
    </div>
  );
}
