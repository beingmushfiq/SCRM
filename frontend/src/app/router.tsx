import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import { LoginPage } from '@/components/auth/LoginPage'
import {
  Dashboard,
  CustomersList,
  CustomerDetail,
  OrdersList,
  OrderForm,
  OrderExtraction,
  OrderDetail,
  LeadsList,
  LeadDetail,
  TelesalesDashboard,
  FulfillmentPipeline,
  ReturnsList,
  ExchangesList,
  TasksList,
  TaskDetail,
  AttendanceList,
  MyAttendance,
  AgentPerformance,
  ReportsCenter,
  NotificationsList,
  UserManagement,
  AuditLog,
  SystemSettings,
} from '@/pages'

export function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />

          <Route
            path="customers"
            element={
              <ProtectedRoute requiredRoles={['admin', 'agent']}>
                <CustomersList />
              </ProtectedRoute>
            }
          />
          <Route
            path="customers/:id"
            element={
              <ProtectedRoute requiredRoles={['admin', 'agent']}>
                <CustomerDetail />
              </ProtectedRoute>
            }
          />

          <Route
            path="orders"
            element={
              <ProtectedRoute requiredRoles={['admin', 'agent']}>
                <OrdersList />
              </ProtectedRoute>
            }
          />
          <Route
            path="orders/new"
            element={
              <ProtectedRoute requiredRoles={['admin', 'agent']}>
                <OrderForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="orders/extract"
            element={
              <ProtectedRoute requiredRoles={['admin', 'agent']}>
                <OrderExtraction />
              </ProtectedRoute>
            }
          />
          <Route
            path="orders/:id"
            element={
              <ProtectedRoute requiredRoles={['admin', 'agent']}>
                <OrderDetail />
              </ProtectedRoute>
            }
          />

          <Route
            path="leads"
            element={
              <ProtectedRoute requiredRoles={['admin', 'telesales']}>
                <LeadsList />
              </ProtectedRoute>
            }
          />
          <Route
            path="leads/:id"
            element={
              <ProtectedRoute requiredRoles={['admin', 'telesales']}>
                <LeadDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="telesales/dashboard"
            element={
              <ProtectedRoute requiredRoles={['admin', 'telesales']}>
                <TelesalesDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="fulfillment"
            element={
              <ProtectedRoute requiredRoles={['admin', 'fulfillment']}>
                <FulfillmentPipeline />
              </ProtectedRoute>
            }
          />
          <Route
            path="fulfillment/returns"
            element={
              <ProtectedRoute requiredRoles={['admin', 'fulfillment']}>
                <ReturnsList />
              </ProtectedRoute>
            }
          />
          <Route
            path="fulfillment/exchanges"
            element={
              <ProtectedRoute requiredRoles={['admin', 'fulfillment']}>
                <ExchangesList />
              </ProtectedRoute>
            }
          />

          <Route path="tasks" element={<TasksList />} />
          <Route path="tasks/:id" element={<TaskDetail />} />

          <Route
            path="attendance"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <AttendanceList />
              </ProtectedRoute>
            }
          />
          <Route
            path="attendance/my"
            element={
              <ProtectedRoute requiredRoles={['agent', 'telesales', 'fulfillment']}>
                <MyAttendance />
              </ProtectedRoute>
            }
          />

          <Route
            path="performance"
            element={
              <ProtectedRoute requiredRoles={['admin', 'agent']}>
                <AgentPerformance />
              </ProtectedRoute>
            }
          />

          <Route
            path="reports"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <ReportsCenter />
              </ProtectedRoute>
            }
          />

          <Route path="notifications" element={<NotificationsList />} />

          <Route
            path="settings/users"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <UserManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="settings/audit"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <AuditLog />
              </ProtectedRoute>
            }
          />
          <Route
            path="settings/config"
            element={
              <ProtectedRoute requiredRoles={['admin']}>
                <SystemSettings />
              </ProtectedRoute>
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
