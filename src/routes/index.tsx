import { createFileRoute, redirect } from '@tanstack/react-router';

// The root URL opens the character list; validateSearch fills the defaults.
export const Route = createFileRoute('/')({
  beforeLoad: () => {
    // TanStack's redirect contract: throw the redirect descriptor.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/characters', search: {} });
  },
});
