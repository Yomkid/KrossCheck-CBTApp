import { Loader2 } from 'lucide-react';

export function LoadingState() {
  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-12 w-12 animate-spin text-gray-500" />
      </div>
    </div>
  );
}