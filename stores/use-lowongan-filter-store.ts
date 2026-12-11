import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type LowonganSourceFilter =
  | "ALL"
  | "MITRA_KAMPUS"
  | "BINAAN_DOSEN"
  | "SAVED";

interface LowonganFilterState {
  activeSource: LowonganSourceFilter;
  searchInput: string;
  appliedSearch: string;
  showAll: boolean;
  selectedLowonganId: string | null;
  savedByUser: Record<string, string[]>;
  setActiveSource: (source: LowonganSourceFilter) => void;
  setSearchInput: (value: string) => void;
  submitSearch: (value?: string) => void;
  clearSearch: () => void;
  setShowAll: (showAll: boolean) => void;
  resetFilters: () => void;
  openDetailModal: (id: string) => void;
  closeDetailModal: () => void;
  toggleSavedLowongan: (userKey: string, lowonganId: string) => boolean;
}

export const useLowonganFilterStore = create<LowonganFilterState>()(
  persist(
    (set, get) => ({
      activeSource: "ALL",
      searchInput: "",
      appliedSearch: "",
      showAll: false,
      selectedLowonganId: null,
      savedByUser: {},
      setActiveSource: (activeSource) => set({ activeSource }),
      setSearchInput: (searchInput) =>
        set({
          searchInput,
          appliedSearch: searchInput.trim(),
        }),
      submitSearch: (value) => {
        const nextValue = value !== undefined ? value : get().searchInput;
        set({
          searchInput: nextValue,
          appliedSearch: nextValue.trim(),
        });
      },
      clearSearch: () => set({ searchInput: "", appliedSearch: "" }),
      setShowAll: (showAll) => set({ showAll }),
      resetFilters: () =>
        set({
          activeSource: "ALL",
          searchInput: "",
          appliedSearch: "",
          showAll: false,
        }),
      openDetailModal: (selectedLowonganId) => set({ selectedLowonganId }),
      closeDetailModal: () => set({ selectedLowonganId: null }),
      toggleSavedLowongan: (userKey, lowonganId) => {
        const currentList = get().savedByUser[userKey] ?? [];
        const exists = currentList.includes(lowonganId);
        const nextList = exists
          ? currentList.filter((id) => id !== lowonganId)
          : [...currentList, lowonganId];

        set((state) => ({
          savedByUser: {
            ...state.savedByUser,
            [userKey]: nextList,
          },
        }));

        return !exists;
      },
    }),
    {
      name: "sinergo-lowongan-bookmarks",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ savedByUser: state.savedByUser }),
    },
  ),
);
