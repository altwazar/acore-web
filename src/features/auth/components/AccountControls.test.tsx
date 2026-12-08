import { screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithRouter } from '../../../test/render-with-router';
import { readStoredSession, storeSession } from '../model';
import { reloadSession } from '../use-auth';
import { AccountControls } from './AccountControls';

const SESSION = { token: 't0ken', username: 'TESTUSER', expiresAt: '2099-01-01T00:00:00Z' };

function signIn(session: typeof SESSION | null) {
  if (session === null) window.localStorage.removeItem('acore-web.auth');
  else storeSession(session);
  reloadSession();
}

describe('AccountControls', () => {
  it('renders nothing while signed out', () => {
    signIn(null);
    renderWithRouter(<AccountControls onSignedOut={vi.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows the name the login returned', () => {
    signIn(SESSION);
    renderWithRouter(<AccountControls onSignedOut={vi.fn()} />);
    expect(screen.getByText('TESTUSER')).toBeInTheDocument();
  });

  it('signing out forgets the session and lets the route move on', async () => {
    signIn(SESSION);
    const onSignedOut = vi.fn();
    renderWithRouter(<AccountControls onSignedOut={onSignedOut} />);

    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(onSignedOut).toHaveBeenCalledTimes(1);
    expect(readStoredSession()).toBeNull();
    expect(screen.queryByText('TESTUSER')).toBeNull();
  });
});
