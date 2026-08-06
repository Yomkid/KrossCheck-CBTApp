// /src/app/projecthub/orders/page.tsx

import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import OrdersContent from './OrdersContent'

export default function OrdersPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading orders...</p>
        </div>
      </div>
    }>
      <OrdersContent />
    </Suspense>
  )
}