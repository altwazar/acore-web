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

  it('links suggestions to the input through a datalist', () => {
    render(
      <DebouncedField
        label="Guild"
        placeholder="ph"
        value={undefined}
        onCommit={vi.fn()}
        listId="guild-options"
        options={['Sturgeon Empire', 'White Tower']}
      />,
    );
    const input = screen.getByLabelText('Guild');
    expect(input).toHaveAttribute('list', 'guild-options');
    const list = document.getElementById('guild-options');
    expect(list).not.toBeNull();
    expect(list?.tagName).toBe('DATALIST');
    expect(list?.querySelectorAll('option')).toHaveLength(2);
    expect(list?.querySelector('option[value="White Tower"]')).not.toBeNull();
    // A suggestion list does not change what the field holds or commits.
    expect(input).toHaveValue('');
  });

  it('renders no datalist when there is nothing to suggest', () => {
    render(
      <DebouncedField
        label="Guild"
        placeholder="ph"
        value={undefined}
        onCommit={vi.fn()}
        listId="guild-options"
        options={[]}
      />,
    );
    expect(screen.getByLabelText('Guild')).not.toHaveAttribute('list');
    expect(document.getElementById('guild-options')).toBeNull();
  });
});
