import { create } from "zustand";

interface LogbookUiState {
  editingLogbookId: string | null;
  previewLogbookId: string | null;
  deletingLogbookId: string | null;
  setEditingLogbookId: (id: string | null) => void;
  setPreviewLogbookId: (id: string | null) => void;
  setDeletingLogbookId: (id: string | null) => void;
  resetLogbookUi: () => void;
}

export const useLogbookStore = create<LogbookUiState>((set) => ({
  editingLogbookId: null,
  previewLogbookId: null,
  deletingLogbookId: null,
  setEditingLogbookId: (editingLogbookId) => set({ editingLogbookId }),
  setPreviewLogbookId: (previewLogbookId) => set({ previewLogbookId }),
  setDeletingLogbookId: (deletingLogbookId) => set({ deletingLogbookId }),
  resetLogbookUi: () =>
    set({
      editingLogbookId: null,
      previewLogbookId: null,
      deletingLogbookId: null,
    }),
}));
