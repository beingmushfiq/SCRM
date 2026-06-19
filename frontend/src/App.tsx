import { Toaster } from 'sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Router } from '@/app/router'

function App() {
  return (
    <TooltipProvider>
      <Router />
      <Toaster position="top-right" richColors />
    </TooltipProvider>
  )
}

export default App
