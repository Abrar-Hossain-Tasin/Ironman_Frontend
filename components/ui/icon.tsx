import {
  Banknote,
  Bike,
  ChartColumn,
  Circle,
  CircleCheck,
  Clock3,
  CreditCard,
  HandCoins,
  History,
  LayoutDashboard,
  ListChecks,
  Mail,
  MapPin,
  MessageSquareWarning,
  PackageCheck,
  PackagePlus,
  Palette,
  PanelTop,
  PhoneCall,
  Receipt,
  Route,
  Scale,
  Send,
  Shirt,
  Smartphone,
  Store,
  Tags,
  TicketPercent,
  TriangleAlert,
  Truck,
  Undo2,
  UserRound,
  UserRoundCog,
  UsersRound,
  Wallet
} from 'lucide-react'
import type { ComponentType, SVGProps } from 'react'
import { IronIcon } from '@/components/ui/iron-icon'

/** For the menu and the figures. */
const icons: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  Banknote,
  Bike,
  ChartColumn,
  CircleCheck,
  Clock3,
  CreditCard,
  HandCoins,
  History,
  Iron: IronIcon,
  LayoutDashboard,
  ListChecks,
  Mail,
  MapPin,
  MessageSquareWarning,
  PackageCheck,
  PackagePlus,
  Palette,
  PanelTop,
  PhoneCall,
  Receipt,
  Route,
  Scale,
  Send,
  Shirt,
  Smartphone,
  Store,
  Tags,
  TicketPercent,
  TriangleAlert,
  Truck,
  Undo2,
  UserRound,
  UserRoundCog,
  UsersRound,
  Wallet
}

type IconProps = {
  name: string
  className?: string
  'aria-hidden'?: boolean
}

export function Icon({ name, ...props }: IconProps) {
  const Component = icons[name] ?? Circle
  return <Component {...props} />
}
