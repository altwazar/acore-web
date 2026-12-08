import { redirect } from '@tanstack/react-router';
import { sessionIsLive } from './model';
import { currentSession } from './use-auth';

// The session guard, called from beforeLoad of every protected route: without
// a live session the app does not exist for the visitor. The address asked for
// travels to the login page as ?next= (a path, not an absolute URL), so the
// sign-in can bring the user back to it.
export function requireSession(location: { pathname: string; searchStr: string }): void {
  if (sessionIsLive(currentSession())) return;
  const next = `${location.pathname}${location.searchStr}`;
  // TanStack's redirect contract: throw the redirect descriptor.
  // eslint-disable-next-line @typescript-eslint/only-throw-error
  throw redirect({ to: '/login', search: { next: next.length > 0 ? next : undefined } });
}
