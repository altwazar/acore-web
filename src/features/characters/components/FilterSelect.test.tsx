import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilterSelect } from './FilterSelect';

describe('FilterSelect', () => {
  it('renders the all-option and reports the raw select value', () => {
    const onChange = vi.fn();
    render(
      <FilterSelect
        label="Race"
        allLabel="All"
        value=""
        options={[
          { value: '4', label: 'NightElf' },
          { value: '11', label: 'Draenei' },
        ]}
        onChange={onChange}
      />,
    );
    const select = screen.getByLabelText('Race');
    expect(select).toHaveValue('');
    expect(select.querySelectorAll('option')).toHaveLength(3);
    fireEvent.change(select, { target: { value: '11' } });
    expect(onChange).toHaveBeenCalledWith('11');
  });

  it('keeps a disabled dropdown inert (catalog still loading)', () => {
    render(
      <FilterSelect label="Class" allLabel="All" value="" options={[]} disabled onChange={vi.fn()} />,
    );
    expect(screen.getByLabelText('Class')).toBeDisabled();
  });
});
