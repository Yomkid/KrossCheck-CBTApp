import { 
  BookText, 
  ClipboardList,
  FileQuestion,
  LineChart,
  LayoutDashboard,
  Plus,
  User,
  ChevronDown,
  Menu,
  X,
  Shield,
  Code,
  ArrowRight,
} from "lucide-react"

export const Icons = {
  logo: () => (
    <svg viewBox="0 0 24 24" fill="currentColor" className="h-6 w-6">
      <path d="M12 2L2 7v10l10 5 10-5V7L12 2z" />
    </svg>
  ),
  dashboard: LayoutDashboard,
  exam: ClipboardList,
  content: BookText,
  question: FileQuestion,
  report: LineChart,
  plus: Plus,
  user: User,
  chevronDown: ChevronDown,
  menu: Menu,
  close: X,
  shield: Shield,
  code: Code,
  arrowRight: ArrowRight,
}