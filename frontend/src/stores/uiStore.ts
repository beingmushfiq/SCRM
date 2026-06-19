import { create } from 'zustand'

interface UiState {
  sidebarCollapsed: boolean
  isMobile: boolean
  toggleSidebar: () => void
  setMobile: (isMobile: boolean) => void
}

export const useUiStore = create<UiState>((set) => ({
  sidebarCollapsed: false,
  isMobile: false,

  toggleSidebar: () => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }))
  },

  setMobile: (isMobile: boolean) => {
    set({ isMobile })
  },
}))
