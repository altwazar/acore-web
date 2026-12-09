import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { IdentityIcon } from './IdentityIcon';

// The identity pictures decorate the words of the row (alt is empty, the node is
// aria-hidden), so these tests read the DOM node: what the table owns is the path
// it builds and, when there is no file, the box it keeps in the cell instead.
describe('IdentityIcon', () => {
  it('draws the picture it was given, at the natural size of its column', () => {
    const { container } = render(
      <IdentityIcon src="/images/wow/icons/medium/chr_human_male_warrior04.jpg" size="medium" />,
    );
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/images/wow/icons/medium/chr_human_male_warrior04.jpg');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('width', '36');
    expect(img).toHaveAttribute('height', '36');
    expect(img).toHaveAttribute('loading', 'lazy');
  });

  it('keeps the shape of art that is not square', () => {
    // A faction banner is 16×23: stretching it to a square would lie about the crest.
    const { container } = render(
      <IdentityIcon
        src="/images/Icon/flags/flag-alliance-medium.png"
        size="medium"
        pixels={{ width: 16, height: 23 }}
      />,
    );
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('width', '16');
    expect(img).toHaveAttribute('height', '23');
  });

  it('sizes art that is not part of the export by the box it is given', () => {
    // A gender mark is site art, 16×16 PNG: it has no column of the export whose
    // natural size could be looked up.
    const { container } = render(
      <IdentityIcon src="/images/icons/female.png" pixels={{ width: 16, height: 16 }} />,
    );
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('width', '16');
    expect(img).toHaveAttribute('height', '16');
  });

  it('keeps the text of the row when there is no art for a value', () => {
    const { container } = render(<IdentityIcon src={undefined} size="medium" />);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-identity-icon="missing"]')).toBeInTheDocument();
  });


  it('replaces the picture with a box when the file is not there', () => {
    // static/ is the user's own copy of the export: a portrait may be missing
    // while the answer is complete.
    const { container } = render(
      <IdentityIcon src="/images/wow/icons/medium/class_warrior.jpg" size="medium" />,
    );
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[data-identity-icon="missing"]')).toBeInTheDocument();
  });

  it('tries the next file again when the row gets another character', () => {
    // The broken state belongs to one file, not to the position in the table.
    const { container, rerender } = render(
      <IdentityIcon src="/images/wow/icons/medium/class_warrior.jpg" size="medium" />,
    );
    fireEvent.error(container.querySelector('img')!);
    rerender(<IdentityIcon src="/images/wow/icons/medium/class_mage.jpg" size="medium" />);
    expect(container.querySelector('img')).toHaveAttribute(
      'src',
      '/images/wow/icons/medium/class_mage.jpg',
    );
  });
});
