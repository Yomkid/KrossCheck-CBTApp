import { CheckFAB } from './check/components/check-fab'

export default function CrossCheckLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-sans bg-stone-50 min-h-screen flex flex-col text-stone-900">
      {children}
      <CheckFAB />
    </div>
  )
}