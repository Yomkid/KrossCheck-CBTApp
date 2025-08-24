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
  Shield,
  Code,
  ArrowRight,
  Loader2,
  Clock,
  CheckCircle,
  FileText,
  UserPlus,
  AlertCircle,
  TrendingUp,
  Calendar,
  Users,
  X,
  CreditCard,
  Bell,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Flag,
  Mail,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react'

import Image from 'next/image'

export const Icons = {
  logo: () => (
    <div className="flex items-center space-x-2 mb-4">
      <Image
        src="/assets/logos/logo.png"
        alt="KrossCheck Logo"
        width={32}
        height={32}
        className="h-8 w-auto"
        priority
        unoptimized
      />

    </div>
  ),
  logoIcon: () => (
    <div className="flex items-center space-x-2 mb-4">
      <Image
        src="/assets/logos/favicon.ico"
        alt="KrossCheck Icon"
        width={32}
        height={32}
        className="h-8 w-auto"
        priority
      />
    </div>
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
  spinner: Loader2,
  clock: Clock,
  checkCircle: CheckCircle,
  fileText: FileText,
  userPlus: UserPlus,
  alertCircle: AlertCircle,
  trendingUp: TrendingUp,
  calendar: Calendar,
  users: Users,
  creditCard: CreditCard,
  bell: Bell,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  bookOpen: BookOpen,
  flag: Flag,
  mail: Mail,
  lock: Lock,
  eye: Eye,
  eyeOff: EyeOff,
}
