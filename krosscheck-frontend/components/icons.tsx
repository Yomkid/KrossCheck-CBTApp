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
    <div className="relative inline-block">
      <div className="flex items-center space-x-2">
        <Image
          src="/assets/logos/logo.png"
          alt="KrossCheck Logo"
          width={1376}
          height={189}
          className="h-8 w-auto"
          priority
          unoptimized
        />
      </div>
      {/* Beta badge positioned at bottom right of logo */}
      {/* <div className="absolute -bottom-1 -right-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-md">
        BETA
      </div> */}
    </div>
  ),
  mobileLogo: () => (
    <div className="relative inline-block">
      <div className="flex items-center space-x-2">
        <Image
          src="/assets/logos/logo.png"
          alt="KrossCheck Logo"
          width={1376}
          height={189}
          className="h-6 w-auto"
          priority
          unoptimized
        />
      </div>
      {/* Beta badge positioned at bottom right of logo */}
      {/* <div className="absolute -bottom-1 -right-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-md">
        BETA
      </div> */}
    </div>
  ),
  eLearningLogo: () => (
    <div className="relative inline-block">
      <div className="flex items-center space-x-2">
        <Image
          src="/assets/logos/logo.png"
          alt="KrossCheck Logo"
          width={1376}
          height={189}
          className="h-8 w-auto"
          priority
          unoptimized
        />
      </div>
      {/* Beta badge positioned at bottom right of logo */}
      <div className="absolute -bottom-1 -right-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-md">
        E-Learning | BETA
      </div>
    </div>
  ),
  projectHubLogo: () => (
    <div className="flex items-center">
      <div className="space-x-2">
        <Image
          src="/assets/logos/logo.png"
          alt="KrossCheck Logo"
          width={1376}
          height={189}
          className="h-8 w-auto"
          priority
          unoptimized
        />
      </div>
      {/* Beta badge positioned at bottom right of logo */}
      {/* <div className="absolute -bottom-1 -right-2 bg-gradient-to-r from-green-500 to-green-600 text-white text-xs font-bold px-2 py-0.5 rounded-full shadow-md">
        ProjectHub | BETA
      </div> */}
    </div>
  ),
  logoIcon: () => (
    <div className="flex items-center space-x-2">
      <Image
        src="/assets/logos/favicon.ico"
        alt="KrossCheck Icon"
        width={1376}
        height={189}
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
