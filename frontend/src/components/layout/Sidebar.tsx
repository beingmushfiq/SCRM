import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  ShoppingCart,
  ScanLine,
  Target,
  Phone,
  Truck,
  RotateCcw,
  RefreshCw,
  ListTodo,
  CalendarCheck,
  Clock,
  BarChart3,
  FileText,
  Bell,
  UserCog,
  Shield,
  Settings,
  MessageSquare,
  Boxes,
  Wallet,
  Plug,
  Bot,
  Workflow,
  TrendingUp,
  KeyRound,
  CreditCard,
  BookOpen,
  MessageCircle,
  ChevronsLeft,
  ChevronsRight,
  type LucideIcon,
} from 'lucide-react'
import { useUiStore } from '@/stores/uiStore'
import { useRole } from '@/hooks/useRole'
import { SIDEBAR_NAV_ITEMS } from '@/lib/constants'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const iconMap: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  ShoppingCart,
  ScanLine,
  Target,
  Phone,
  Truck,
  RotateCcw,
  RefreshCw,
  ListTodo,
  CalendarCheck,
  Clock,
  BarChart3,
  FileText,
  Bell,
  UserCog,
  Shield,
  Settings,
  MessageSquare,
  Boxes,
  Wallet,
  Plug,
  Bot,
  Workflow,
  TrendingUp,
  KeyRound,
  CreditCard,
  BookOpen,
  MessageCircle,
}

export function Sidebar() {
  const { sidebarCollapsed, toggleSidebar } = useUiStore()
  const { canAccess } = useRole()
  const location = useLocation()

  const filteredNavItems = SIDEBAR_NAV_ITEMS.filter((item) =>
    canAccess(item.roles),
  )

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-40 flex flex-col bg-primary text-white transition-all duration-300',
        sidebarCollapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* Logo */}
      <div className="flex h-14 items-center justify-center border-b border-white/10 px-4">
        {sidebarCollapsed ? (
          <span className="text-lg font-bold tracking-tight">SCRM</span>
        ) : (
          <span className="text-lg font-bold tracking-tight">Smart CRM</span>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-2">
        <nav className="flex flex-col gap-0.5 px-2">
          {filteredNavItems.map((item) => {
            const Icon = iconMap[item.icon]
            const isActive =
              item.path === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.path)

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={cn(
                  'flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/70 hover:bg-white/10 hover:text-white',
                  sidebarCollapsed && 'justify-center px-0',
                )}
                title={sidebarCollapsed ? item.title : undefined}
              >
                {Icon && <Icon className="h-5 w-5 shrink-0" />}
                {!sidebarCollapsed && (
                  <span className="truncate">{item.title}</span>
                )}
              </NavLink>
            )
          })}
        </nav>
      </ScrollArea>

      {/* Collapse/Expand Toggle */}
      <div className="border-t border-white/10 p-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          className={cn(
            'w-full text-white hover:bg-white/10 hover:text-white',
            sidebarCollapsed && 'justify-center px-0',
          )}
        >
          {sidebarCollapsed ? (
            <ChevronsRight className="h-4 w-4" />
          ) : (
            <>
              <ChevronsLeft className="h-4 w-4" />
              <span>Collapse</span>
            </>
          )}
        </Button>
      </div>
    </aside>
  )
}
