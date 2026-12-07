import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BotsFilter } from './BotsFilter';

const labels = { all: 'All', bots: 'Bots only', players: 'Players only' };

describe('BotsFilter', () => {
  it('marks the active choice with aria-pressed', () => {
    render(<BotsFilter value="bots" labels={labels} onChange={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Bots only' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports the clicked choice', () => {
    const onChange = vi.fn();
    render(<BotsFilter value="all" labels={labels} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Players only' }));
    expect(onChange).toHaveBeenCalledWith('players');
  });
});
