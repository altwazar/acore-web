import { createRootRoute, Link, Outlet, useNavigate } from '@tanstack/react-router';
import { AccountControls } from '../features/auth/components/AccountControls';
import { LocaleSwitcher } from '../shared/i18n/LocaleSwitcher';
import { useLocale } from '../shared/i18n';

export const Route = createRootRoute({ component: RootLayout });

// App chrome: header with app title, navigation, account block and language
// switcher. Signed-out visitors see only the title and the switcher — every
// page behind them belongs to the login.
function RootLayout() {
  const { ui } = useLocale();
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
          <span className="text-lg font-semibold tracking-wide text-amber-300">{ui.app.title}</span>
          <span className="hidden text-sm text-slate-400 sm:inline">{ui.app.subtitle}</span>
          <nav className="ml-auto flex items-center gap-4">
            <Link
              to="/characters"
              activeProps={{ className: 'text-amber-300' }}
              className="text-sm text-slate-200 underline-offset-4 hover:underline"
            >
              {ui.app.nav.characters}
            </Link>
            <AccountControls
              onSignedOut={() => void navigate({ to: '/login', search: {} })}
            />
            <LocaleSwitcher />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
