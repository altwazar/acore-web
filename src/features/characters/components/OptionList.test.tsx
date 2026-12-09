import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { OptionList } from './OptionList';

const options = [
  {
    value: '4',
    label: 'NightElf',
    art: [
      { src: '/images/wow/icons/small/race_nightelf_male.jpg', pixels: { width: 18, height: 18 } },
      { src: '/images/wow/icons/small/race_nightelf_female.jpg', pixels: { width: 18, height: 18 } },
    ],
  },
  {
    value: '10',
    label: 'BloodElf',
    art: [
      { src: '/images/wow/icons/small/race_bloodelf_male.jpg', pixels: { width: 18, height: 18 } },
      { src: '/images/wow/icons/small/race_bloodelf_female.jpg', pixels: { width: 18, height: 18 } },
    ],
  },
];

function renderList(onChange = vi.fn(), value = '') {
  const view = render(
    <OptionList label="Race" allLabel="All" value={value} options={options} onChange={onChange} />,
  );
  return { ...view, trigger: screen.getByRole('button', { name: /^Race/ }), onChange };
}

// The control replaces a native <select>, so these tests ask the questions a
// native one answers: what is selected, can the keyboard reach every row, and
// what lands in the URL when a row is picked.
describe('OptionList', () => {
  it('starts closed and shows only the selected value', () => {
    const { trigger } = renderList();
    expect(trigger).toHaveAttribute('aria-haspopup', 'listbox');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveTextContent('All');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('lists the "All" row first, then every option as it was given', () => {
    renderList();
    fireEvent.click(screen.getByRole('button', { name: /^Race/ }));
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'All',
      'NightElf',
      'BloodElf',
    ]);
  });

  it('draws the art of a row beside its words, in the order it was given', () => {
    // A race option carries both faces of the race, the man first: the picture
    // must not imply a gender the filter does not set.
    renderList();
    fireEvent.click(screen.getByRole('button', { name: /^Race/ }));
    const nightElf = screen.getByRole('option', { name: 'NightElf' });
    expect([...nightElf.querySelectorAll('img')].map((img) => img.getAttribute('src'))).toEqual([
      '/images/wow/icons/small/race_nightelf_male.jpg',
      '/images/wow/icons/small/race_nightelf_female.jpg',
    ]);
    // The art repeats the label, so it stays out of the way of a reader.
    expect(nightElf.querySelectorAll('img[alt=""][aria-hidden]')).toHaveLength(2);
  });

  it('shows the pictures of the value it carries, before the arrow', () => {
    render(<OptionList label="Race" allLabel="All" value="10" options={options} onChange={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: /BloodElf/ });
    expect(trigger.querySelectorAll('img')).toHaveLength(2);
    expect(trigger.querySelector('img')).toHaveAttribute(
      'src',
      '/images/wow/icons/small/race_bloodelf_male.jpg',
    );
  });

  it('marks the current value selected and commits the row under the keyboard', () => {
    const { trigger, onChange } = renderList();
    fireEvent.click(trigger);
    const listbox = screen.getByRole('listbox');
    expect(screen.getByRole('option', { name: 'All' })).toHaveAttribute('aria-selected', 'true');
    // The listbox has no focus of its own: the trigger keeps it and points here.
    expect(listbox).toHaveAttribute('aria-activedescendant');
    const active = listbox.getAttribute('aria-activedescendant') as string;
    expect(document.getElementById(active)?.textContent).toBe('All');

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('4');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens on the row that is already chosen, so arrows only have to walk', () => {
    const { trigger, onChange } = renderList(vi.fn(), '10');
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const listbox = screen.getByRole('listbox');
    expect(document.getElementById(listbox.getAttribute('aria-activedescendant') as string)).toHaveTextContent(
      'BloodElf',
    );
    // One more step wraps to the first row, the "All" of the filter bar.
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: ' ' });
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('walks to the ends with Home and End and closes on Escape without choosing', () => {
    const { trigger, onChange } = renderList();
    fireEvent.click(trigger);
    fireEvent.keyDown(trigger, { key: 'End' });
    expect(screen.getByRole('listbox').getAttribute('aria-activedescendant')).toBe(
      document.querySelector('[role="option"]:last-child')?.id,
    );
    fireEvent.keyDown(trigger, { key: 'Home' });
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('closes when focus walks away, and keeps the value it had', () => {
    const { trigger, onChange } = renderList(vi.fn(), '4');
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    const outside = document.createElement('button');
    document.body.append(outside);
    fireEvent.blur(trigger.parentElement as HTMLElement, { relatedTarget: outside });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /NightElf/ })).toBeInTheDocument();
  });

  it('closes on a press outside it, even where nothing can take focus', () => {
    const { trigger, onChange } = renderList(vi.fn(), '4');
    fireEvent.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    // The page background: the focus rule above cannot know about this one.
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /NightElf/ })).toBeInTheDocument();
  });

  it('keeps the row a press and a release land on, though the press comes first', () => {
    const { trigger, onChange } = renderList();
    fireEvent.click(trigger);
    const row = screen.getByRole('option', { name: 'BloodElf' });
    // A press inside the control is not an outside one, so the row is still
    // mounted for the click that follows it.
    fireEvent.mouseDown(row);
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    fireEvent.click(row);
    expect(onChange).toHaveBeenCalledWith('10');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('watches the document only while the panel is up', () => {
    const added = vi.spyOn(document, 'addEventListener');
    const removed = vi.spyOn(document, 'removeEventListener');
    const watching = () =>
      added.mock.calls.filter(([type]) => type === 'mousedown').length -
      removed.mock.calls.filter(([type]) => type === 'mousedown').length;

    const { trigger, unmount } = renderList();
    expect(watching()).toBe(0);

    fireEvent.click(trigger);
    expect(watching()).toBe(1);
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(watching()).toBe(0);

    fireEvent.click(trigger);
    expect(watching()).toBe(1);
    unmount();
    expect(watching()).toBe(0);

    added.mockRestore();
    removed.mockRestore();
  });

  it('stays inert while the catalog behind it is still loading', () => {
    const onChange = vi.fn();
    render(
      <OptionList
        label="Race"
        allLabel="All"
        value=""
        options={[]}
        disabled
        onChange={onChange}
      />,
    );
    const trigger = screen.getByRole('button', { name: /^Race/ });
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
