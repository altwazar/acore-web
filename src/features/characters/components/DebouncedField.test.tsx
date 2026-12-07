import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DebouncedField } from './DebouncedField';

describe('DebouncedField', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('commits the trimmed value after the delay, not per keystroke', () => {
    const onCommit = vi.fn();
    render(
      <DebouncedField label="Search" placeholder="ph" value={undefined} onCommit={onCommit} />,
    );
    const input = screen.getByLabelText('Search');
    fireEvent.change(input, { target: { value: 'or' } });
    fireEvent.change(input, { target: { value: 'ork' } });
    vi.advanceTimersByTime(299);
    expect(onCommit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit).toHaveBeenCalledWith('ork');
  });

  it('commits undefined when the field is emptied (filter off, not empty string)', () => {
    const onCommit = vi.fn();
    render(<DebouncedField label="Search" placeholder="ph" value="ork" onCommit={onCommit} />);
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: '   ' } });
    vi.advanceTimersByTime(300);
    expect(onCommit).toHaveBeenCalledWith(undefined);
  });

  it('follows external resets without re-committing them', () => {
    const onCommit = vi.fn();
    const { rerender } = render(
      <DebouncedField label="Search" placeholder="ph" value="ork" onCommit={onCommit} />,
    );
    // User empties the field and the debounce commits, then the URL drops the
    // filter; the visible text must follow the prop, not the stale draft.
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: '' } });
    vi.advanceTimersByTime(300);
    expect(onCommit).toHaveBeenCalledWith(undefined);
    rerender(<DebouncedField label="Search" placeholder="ph" value={undefined} onCommit={onCommit} />);
    expect(screen.getByLabelText('Search')).toHaveValue('');
    vi.advanceTimersByTime(300);
    expect(onCommit).toHaveBeenCalledTimes(1);
  });

  it('shows a committed draft without shadowing later external resets', () => {
    const onCommit = vi.fn();
    const { rerender } = render(
      <DebouncedField label="Search" placeholder="ph" value={undefined} onCommit={onCommit} />,
    );
    fireEvent.change(screen.getByLabelText('Search'), { target: { value: 'ork' } });
    vi.advanceTimersByTime(300);
    rerender(<DebouncedField label="Search" placeholder="ph" value="ork" onCommit={onCommit} />);
    expect(screen.getByLabelText('Search')).toHaveValue('ork');
    // "Clear filters" from the outside while the input still shows the text.
    rerender(<DebouncedField label="Search" placeholder="ph" value={undefined} onCommit={onCommit} />);
    expect(screen.getByLabelText('Search')).toHaveValue('');
  });

  it('does not commit on mount', () => {
    const onCommit = vi.fn();
    render(<DebouncedField label="Search" placeholder="ph" value="keep" onCommit={onCommit} />);
    vi.advanceTimersByTime(1000);
    expect(onCommit).not.toHaveBeenCalled();
  });
});
