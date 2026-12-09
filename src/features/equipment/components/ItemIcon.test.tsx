import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ItemIcon } from './ItemIcon';

// The icon is decoration beside the name of the item (alt is empty), so these
// tests read the DOM node rather than an accessibility query: what the card
// promises is the path of the file and, when there is none, a frame instead.
describe('ItemIcon', () => {
  it('draws the file the API named, at the size of the export', () => {
    const { container } = render(<ItemIcon icon="inv_helmet_130" quality={3} />);
    const img = container.querySelector('img');
    // The src of the picture, not its loading: jsdom never fetches an image, and
    // what the code owns is the path it builds out of the name.
    expect(img).toHaveAttribute('src', '/images/wow/icons/large/inv_helmet_130.jpg');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('loading', 'lazy');
  });

  it('draws a blank frame when the item has no icon at all', () => {
    const { container } = render(<ItemIcon icon={undefined} quality={2} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-item-icon="missing"]')).toBeInTheDocument();
  });

  it('replaces the picture with a blank frame when the file is not there', () => {
    // static/ is the user's own copy of the MPQ export: one icon may be missing
    // while the answer is complete, and the tile has to keep every word of it.
    const { container } = render(<ItemIcon icon="inv_helmet_130" quality={4} />);
    const img = container.querySelector('img');
    expect(img).not.toBeNull();
    fireEvent.error(img!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-item-icon="missing"]')).toBeInTheDocument();
  });

  it('tries the next file again when the tile gets another item', () => {
    // The broken state belongs to one file, not to the position on the screen.
    const { container, rerender } = render(<ItemIcon icon="inv_helmet_130" quality={4} />);
    fireEvent.error(container.querySelector('img')!);
    rerender(<ItemIcon icon="inv_shield_50" quality={4} />);
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/images/wow/icons/large/inv_shield_50.jpg',
    );
  });
});
