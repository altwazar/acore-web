import { useState } from 'react';
import type { FormEvent } from 'react';
import { useRouter } from '@tanstack/react-router';
import { TransportError } from '../../../shared/api/client';
import { ApiError } from '../../../shared/api/problem';
import { useLocale, format, type Messages } from '../../../shared/i18n';
import { loginFormSchema } from '../model';
import { useLogin } from '../use-auth';

// The sign-in form. The client-side checks of loginFormSchema answer first —
// an empty or overlong name never reaches the API, as an invalid character
// name does not on the card. The server's refusals get our own labels by
// status: 401 is the pair (the server deliberately does not tell name from
// password apart), 403 is a locked/banned/bot account, 429 is the login
// throttle with its Retry-After, anything else is the generic failure.
export function LoginPage({ next }: { next?: string }) {
  const { ui } = useLocale();
  const router = useRouter();
  const login = useLogin();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [invalid, setInvalid] = useState<{ username?: boolean; password?: boolean }>({});

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginFormSchema.safeParse({ username, password });
    if (!parsed.success) {
      const fields = new Set(parsed.error.issues.map((issue) => issue.path[0]));
      setInvalid({ username: fields.has('username'), password: fields.has('password') });
      return;
    }
    setInvalid({});
    login.mutate(parsed.data, {
      // The session is in the store by the time onSuccess runs; the guard on
      // the target route lets the navigation through.
      onSuccess: () => router.history.push(next ?? '/characters'),
    });
  }

  const refusal = loginFailure(ui, login.error);

  return (
    <section aria-labelledby="login-heading" className="mx-auto max-w-sm">
      <h1 id="login-heading" className="text-2xl font-semibold text-amber-300">
        {ui.auth.title}
      </h1>
      <p className="mt-1 text-sm text-slate-400">{ui.auth.subtitle}</p>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-1 text-sm">
          <label htmlFor="login-username" className="text-slate-300">
            {ui.auth.username}
          </label>
          <input
            id="login-username"
            name="username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            aria-invalid={invalid.username === true}
            aria-describedby={invalid.username ? 'login-username-error' : undefined}
            className="rounded border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          {invalid.username && (
            <span id="login-username-error" role="alert" className="text-red-400">
              {ui.auth.badUsername}
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1 text-sm">
          <label htmlFor="login-password" className="text-slate-300">
            {ui.auth.password}
          </label>
          <input
            id="login-password"
            name="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            aria-invalid={invalid.password === true}
            aria-describedby={invalid.password ? 'login-password-error' : undefined}
            className="rounded border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100"
          />
          {invalid.password && (
            <span id="login-password-error" role="alert" className="text-red-400">
              {ui.auth.badPassword}
            </span>
          )}
        </div>
        {refusal !== null && (
          <p role="alert" className="text-sm text-red-400">
            {refusal}
          </p>
        )}
        <button
          type="submit"
          disabled={login.isPending}
          className="rounded bg-amber-600 px-3 py-2 font-medium text-slate-950 hover:bg-amber-500 disabled:opacity-50"
        >
          {ui.auth.submit}
        </button>
      </form>
    </section>
  );
}

// Maps a sign-in failure to a label of the dictionary; null when there is
// none (yet). The problem details of the API are English whatever ?locale=
// says, so every branch is our own text, chosen by status alone.
function loginFailure(ui: Messages, error: unknown): string | null {
  if (error === null || error === undefined) return null;
  if (error instanceof ApiError) {
    switch (error.status) {
      case 401:
        return ui.auth.invalidCredentials;
      case 403:
        return ui.auth.forbidden;
      case 429:
        return error.retryAfterSeconds === undefined
          ? ui.auth.tooManySoon
          : format(ui.auth.tooMany, { seconds: error.retryAfterSeconds });
      default:
        return ui.auth.failed;
    }
  }
  if (error instanceof TransportError) return ui.auth.failed;
  return ui.auth.failed;
}
