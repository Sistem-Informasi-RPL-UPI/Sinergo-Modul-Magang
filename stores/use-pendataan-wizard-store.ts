import { create } from "zustand";

export type PendataanWizardStep = 1 | 2 | 3 | 4;

interface PendataanWizardState {
  currentStep: PendataanWizardStep;
  isMkPickerOpen: boolean;
  mkSearchQuery: string;
  setCurrentStep: (step: PendataanWizardStep) => void;
  goNextStep: () => void;
  goPrevStep: () => void;
  setMkPickerOpen: (open: boolean) => void;
  setMkSearchQuery: (query: string) => void;
  resetWizardUi: () => void;
}

export const usePendataanWizardStore = create<PendataanWizardState>((set) => ({
  currentStep: 1,
  isMkPickerOpen: false,
  mkSearchQuery: "",
  setCurrentStep: (currentStep) => set({ currentStep }),
  goNextStep: () =>
    set((state) => ({
      currentStep:
        state.currentStep < 4
          ? ((state.currentStep + 1) as PendataanWizardStep)
          : 4,
    })),
  goPrevStep: () =>
    set((state) => ({
      currentStep:
        state.currentStep > 1
          ? ((state.currentStep - 1) as PendataanWizardStep)
          : 1,
    })),
  setMkPickerOpen: (isMkPickerOpen) =>
    set((state) => ({
      isMkPickerOpen,
      mkSearchQuery: isMkPickerOpen ? state.mkSearchQuery : "",
    })),
  setMkSearchQuery: (mkSearchQuery) => set({ mkSearchQuery }),
  resetWizardUi: () =>
    set({
      currentStep: 1,
      isMkPickerOpen: false,
      mkSearchQuery: "",
    }),
}));
