// app/(auth)/layout.tsx
import '../globals.css'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
        {children}
      </body>
    </html>
  )
}