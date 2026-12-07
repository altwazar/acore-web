import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

// Toolchain smoke test: React rendering and Tailwind class extraction both work.
describe('toolchain', () => {
  it('renders the app shell', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('acore-web');
  });
});
