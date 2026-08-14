// /src/app/projecthub/listings/page.tsx

import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import ListingsContent from './ListingsContent'

export default function ListingsPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading listings...</p>
        </div>
      </div>
    }>
      <ListingsContent />
    </Suspense>
  )
}