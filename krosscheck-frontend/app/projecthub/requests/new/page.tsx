// /src/app/projecthub/requests/new/page.tsx

import { Suspense } from 'react'
import { Loader2 } from 'lucide-react'
import PostRequestContent from './PostRequestContent'

export default function PostRequestPage() {
  return (
    <Suspense fallback={
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-12">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">Loading form...</p>
          </div>
        </div>
      </div>
    }>
      <PostRequestContent />
    </Suspense>
  )
}