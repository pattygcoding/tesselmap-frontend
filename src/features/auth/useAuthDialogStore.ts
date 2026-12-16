import { create } from 'zustand';

interface AuthDialogState {
  open: boolean;
  openAuthDialog: () => void;
  closeAuthDialog: () => void;
}

/**
 * App-level sign-in dialog state. A single AuthDialogHost renders the dialog, so any surface
 * (header account button, a gated Save action, the saved maps page) can open sign-in without
 * mounting a second dialog.
 */
export const useAuthDialogStore = create<AuthDialogState>((set) => ({
  open: false,
  openAuthDialog: () => set({ open: true }),
  closeAuthDialog: () => set({ open: false }),
}));
