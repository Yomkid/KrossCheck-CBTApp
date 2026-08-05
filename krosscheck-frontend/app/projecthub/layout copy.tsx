import { ReactNode } from 'react'
import { headers } from 'next/headers'
import { ProjectHubLayout } from '@/components/projecthub/ProjectHubLayout'

export default function Layout({ children }: { children: ReactNode }) {
  // Get current pathname for active sidebar state
  // In a real app this would come from cookies/session
  const headersList = headers()
  const pathname = headersList.get('x-pathname') ?? '/projecthub'

  return (
    <ProjectHubLayout activePath={pathname}>
      {children}
    </ProjectHubLayout>
  )
}