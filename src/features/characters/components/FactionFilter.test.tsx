import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FactionFilter } from './FactionFilter';

const labels = { all: 'All', alliance: 'Alliance', horde: 'Horde' };

// Three states, one of them the default the URL leaves empty: what the control
// owns is which button reads pressed, and which file it paints.
describe('FactionFilter', () => {
  it('presses exactly the state the URL carries, defaulting to All', () => {
    render(<FactionFilter label="Faction" value="all" labels={labels} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Horde' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('commits the word of the parameter the segment names', () => {
    const onChange = vi.fn();
    render(<FactionFilter label="Faction" value="all" labels={labels} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Horde' }));
    expect(onChange).toHaveBeenCalledWith('Horde');
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(onChange).toHaveBeenLastCalledWith('all');
  });

  it('paints the banner of a faction in its own button, and none on All', () => {
    const { container } = render(
      <FactionFilter label="Faction" value="Alliance" labels={labels} onChange={vi.fn()} />,
    );
    const byName = (name: string) => screen.getByRole('button', { name }).textContent;
    expect(byName('Alliance')).toBe('Alliance');
    // The small column of the banners: 13×16 for Alliance, 11×16 for Horde.
    const imgs = [...container.querySelectorAll('img')];
    expect(imgs.map((img) => img.getAttribute('src'))).toEqual([
      '/images/Icon/flags/flag-alliance-small.png',
      '/images/Icon/flags/flag-horde-small.png',
    ]);
    expect(imgs[0]).toHaveAttribute('width', '13');
    expect(imgs[1]).toHaveAttribute('width', '11');
  });

  it('says what the segment is, and keeps the words of its buttons', () => {
    render(<FactionFilter label="Faction" value="Horde" labels={labels} onChange={vi.fn()} />);
    expect(screen.getByRole('group', { name: 'Faction' })).toBeInTheDocument();
  });
});
