import { Button } from "@/shadcn/ui/button";

interface LoadErrorProps {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
}

// DEV_NOTE: What every page shows when its data can't be loaded (docs/ux.md, "States")
export default function LoadError({ message, onRetry, isRetrying }: LoadErrorProps) {
  return (
    <div role="alert" className="flex flex-col items-start gap-3">
      <p className="text-muted-foreground">{message}</p>
      <Button variant="outline" disabled={isRetrying} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
