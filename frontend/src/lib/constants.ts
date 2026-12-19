export const API_BASE_URL = '/api'

export const ROLES = {
  admin: 'admin',
  agent: 'agent',
  telesales: 'telesales',
  fulfillment: 'fulfillment',
} as const

export const ORDER_STATUSES = [
  'new',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
  'hold',
  'cancelled',
  'returned',
  'exchanged',
] as const

export const LEAD_STATUSES = [
  'new',
  'contacted',
  'interested',
  'confirmed',
  'converted',
  'rejected',
  'follow_up',
] as const

export const TASK_STATUSES = [
  'pending',
  'in_progress',
  'completed',
  'overdue',
] as const

export const TASK_PRIORITIES = [
  'low',
  'medium',
  'high',
  'urgent',
] as const

export const CALL_STATUSES = [
  'success',
  'rejected',
  'no_response',
  'busy',
  'follow_up',
  'confirmed',
] as const

export interface SidebarNavItem {
  title: string
  icon: string
  path: string
  roles: string[]
}

export const SIDEBAR_NAV_ITEMS: SidebarNavItem[] = [
  {
    title: 'Dashboard',
    icon: 'LayoutDashboard',
    path: '/',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales, ROLES.fulfillment],
  },
  {
    title: 'Customers',
    icon: 'Users',
    path: '/customers',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales, ROLES.fulfillment],
  },
  {
    title: 'Orders',
    icon: 'ShoppingCart',
    path: '/orders',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales, ROLES.fulfillment],
  },
  {
    title: 'Order Extraction',
    icon: 'ScanLine',
    path: '/orders/extract',
    roles: [ROLES.admin, ROLES.agent],
  },
  {
    title: 'Leads',
    icon: 'Target',
    path: '/leads',
    roles: [ROLES.admin, ROLES.telesales],
  },
  {
    title: 'Telesales Dashboard',
    icon: 'Phone',
    path: '/telesales/dashboard',
    roles: [ROLES.admin, ROLES.telesales],
  },
  {
    title: 'Fulfillment',
    icon: 'Truck',
    path: '/fulfillment',
    roles: [ROLES.admin, ROLES.fulfillment],
  },
  {
    title: 'Returns',
    icon: 'RotateCcw',
    path: '/fulfillment/returns',
    roles: [ROLES.admin, ROLES.fulfillment],
  },
  {
    title: 'Exchanges',
    icon: 'RefreshCw',
    path: '/fulfillment/exchanges',
    roles: [ROLES.admin, ROLES.fulfillment],
  },
  {
    title: 'Tasks',
    icon: 'ListTodo',
    path: '/tasks',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales, ROLES.fulfillment],
  },
  {
    title: 'Attendance',
    icon: 'CalendarCheck',
    path: '/attendance',
    roles: [ROLES.admin],
  },
  {
    title: 'My Attendance',
    icon: 'Clock',
    path: '/attendance/my',
    roles: [ROLES.agent, ROLES.telesales, ROLES.fulfillment],
  },
  {
    title: 'Performance',
    icon: 'BarChart3',
    path: '/performance',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales, ROLES.fulfillment],
  },
  {
    title: 'Reports',
    icon: 'FileText',
    path: '/reports',
    roles: [ROLES.admin],
  },
  {
    title: 'Notifications',
    icon: 'Bell',
    path: '/notifications',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales, ROLES.fulfillment],
  },
  {
    title: 'User Management',
    icon: 'UserCog',
    path: '/settings/users',
    roles: [ROLES.admin],
  },
  {
    title: 'Audit Log',
    icon: 'Shield',
    path: '/settings/audit',
    roles: [ROLES.admin],
  },
  {
    title: 'Inbox',
    icon: 'MessageSquare',
    path: '/inbox',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales],
  },
  {
    title: 'Inventory',
    icon: 'Boxes',
    path: '/inventory',
    roles: [ROLES.admin, ROLES.agent, ROLES.fulfillment],
  },
  {
    title: 'Payments',
    icon: 'Wallet',
    path: '/payments',
    roles: [ROLES.admin, ROLES.agent],
  },
  {
    title: 'AI Agents',
    icon: 'Bot',
    path: '/ai-agents',
    roles: [ROLES.admin, ROLES.agent],
  },
  {
    title: 'Workflows',
    icon: 'Workflow',
    path: '/workflows',
    roles: [ROLES.admin],
  },
  {
    title: 'Comment-to-DM',
    icon: 'MessageCircle',
    path: '/comments',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales],
  },
  {
    title: 'Knowledge Base',
    icon: 'BookOpen',
    path: '/knowledge-base',
    roles: [ROLES.admin, ROLES.agent, ROLES.telesales],
  },
  {
    title: 'Profit OS',
    icon: 'TrendingUp',
    path: '/profit',
    roles: [ROLES.admin],
  },
  {
    title: 'Developer API',
    icon: 'KeyRound',
    path: '/settings/developer',
    roles: [ROLES.admin],
  },
  {
    title: 'Billing',
    icon: 'CreditCard',
    path: '/settings/billing',
    roles: [ROLES.admin],
  },
  {
    title: 'Integrations',
    icon: 'Plug',
    path: '/settings/integrations',
    roles: [ROLES.admin],
  },
  {
    title: 'Settings',
    icon: 'Settings',
    path: '/settings/config',
    roles: [ROLES.admin],
  },
]
