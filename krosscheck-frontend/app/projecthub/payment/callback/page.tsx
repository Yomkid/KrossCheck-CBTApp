// /src/app/projecthub/payment/callback/page.tsx

import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import PaymentCallbackContent from './PaymentCallbackContent'

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Processing payment...</p>
        </div>
      </div>
    }>
      <PaymentCallbackContent />
    </Suspense>
  )
}