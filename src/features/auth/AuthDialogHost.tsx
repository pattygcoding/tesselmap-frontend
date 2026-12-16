import { AuthDialog } from './AuthDialog';
import { useAuthDialogStore } from './useAuthDialogStore';

/** Single app-level host: account and gated actions open this one dialog instance. */
export function AuthDialogHost() {
  const open = useAuthDialogStore((s) => s.open);
  const close = useAuthDialogStore((s) => s.closeAuthDialog);
  return <AuthDialog open={open} onClose={close} />;
}
