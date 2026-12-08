import { useQueryClient } from '@tanstack/react-query';
import { format, useLocale } from '../../../shared/i18n';
import { logout, useSession } from '../use-auth';

// The account block of the header: the name the login answer carried and a
// way out. The server keeps no sessions and cannot revoke a token, so signing
// out means forgetting the token here and dropping what it has fetched.
export function AccountControls({ onSignedOut }: { onSignedOut: () => void }) {
  const { ui } = useLocale();
  const session = useSession();
  const queryClient = useQueryClient();
  if (session === null) return null;

  return (
    <span className="flex items-center gap-3">
      <span className="text-sm text-slate-300" title={format(ui.auth.signedInAs, { username: session.username })}>
        {session.username}
      </span>
      <button
        type="button"
        onClick={() => {
          logout(queryClient);
          onSignedOut();
        }}
        className="text-sm text-slate-200 underline-offset-4 hover:underline"
      >
        {ui.auth.logout}
      </button>
    </span>
  );
}
