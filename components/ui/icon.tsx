import {
  AlertOctagon,
  Banknote,
  BriefcaseBusiness,
  Check,
  Circle,
  Clock3,
  Droplets,
  Footprints,
  History,
  LayoutDashboard,
  ListChecks,
  Mail,
  Menu,
  PackageCheck,
  PanelTop,
  Phone,
  RefreshCw,
  Rows3,
  Search,
  Send,
  Shirt,
  Smartphone,
  Sparkle,
  Sparkles,
  MapPin,
  Truck,
  UserRound,
  WalletCards,
  Waves,
  X
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const icons: Record<string, LucideIcon> = {
  AlertOctagon,
  Banknote,
  BriefcaseBusiness,
  Check,
  Circle,
  Clock3,
  Droplets,
  Footprints,
  History,
  LayoutDashboard,
  ListChecks,
  Mail,
  Menu,
  PackageCheck,
  PanelTop,
  Phone,
  RefreshCw,
  Rows3,
  Search,
  Send,
  Shirt,
  Smartphone,
  Sparkle,
  Sparkles,
  MapPin,
  Truck,
  UserRound,
  WalletCards,
  Waves,
  X
}

type IconProps = {
  name: string
  className?: string
  'aria-hidden'?: boolean
}

export function Icon({ name, className, ...props }: IconProps) {
  const Component = icons[name] ?? Circle
  return <Component className={className} {...props} />
}
