import { createFileRoute } from '@tanstack/react-router';
import { LoginPage } from '../features/auth/components/LoginPage';
import { loginSearchSchema } from '../features/auth/model';

// The sign-in page. The guards of the protected routes send visitors here with
// the address they came from in ?next=; LoginPage returns to it after a
// successful login. Garbage in ?next= falls to the default (the list).
export const Route = createFileRoute('/login')({
  validateSearch: (searchParams: Record<string, unknown>) =>
    loginSearchSchema.parse(searchParams),
  component: LoginRoute,
});

function LoginRoute() {
  const { next } = Route.useSearch();
  return <LoginPage next={next} />;
}
