import { create } from "zustand";
import type { ActiveWorkspaceMode } from "@/types";

interface UiState {
  isMobileSidebarOpen: boolean;
  isLogoutDialogOpen: boolean;
  activeMode: ActiveWorkspaceMode | null;
  setMobileSidebarOpen: (open: boolean) => void;
  toggleMobileSidebar: () => void;
  setLogoutDialogOpen: (open: boolean) => void;
  setActiveMode: (mode: ActiveWorkspaceMode) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isMobileSidebarOpen: false,
  isLogoutDialogOpen: false,
  activeMode: null,
  setMobileSidebarOpen: (open) => set({ isMobileSidebarOpen: open }),
  toggleMobileSidebar: () =>
    set((state) => ({ isMobileSidebarOpen: !state.isMobileSidebarOpen })),
  setLogoutDialogOpen: (open) => set({ isLogoutDialogOpen: open }),
  setActiveMode: (mode) => set({ activeMode: mode }),
}));
