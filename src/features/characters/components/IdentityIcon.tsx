import { useState } from 'react';
import { ICON_PIXELS, type IconBox, type IconSize } from '../../../shared/assets/icons';

// One of the two boxes is required: a picture is either one size of the MPQ
// export, or a piece of site art whose numbers we know. `pixels` wins when both
// are given, because the height of a banner does not follow its directory.
type IdentityIconProps = {
  /** The picture to draw; undefined means there is no art for this value. */
  src: string | undefined;
} & (
  /** A size of the export: the box is the natural square that size has. */
  | { size: IconSize; pixels?: IconBox }
  /** Art outside the export: a banner (16×23), a gender mark (16×16). */
  | { size?: IconSize; pixels: IconBox }
);

/**
 * A decorative picture of a character's identity — the portrait, the class
 * crest, the banner of a faction. Nothing here depends on the MPQ export being
 * on disk: a value with no art, and a file that is not there, leave a blank box
 * of the same size, and the row keeps every word the API sent.
 *
 * alt is empty and the node is aria-hidden: these pictures repeat what the cell
 * already says as text (raceName, className), so they are decoration for a
 * reader who hears the row, not a second voice.
 */
export function IdentityIcon({ src, size, pixels }: IdentityIconProps) {
  const box = boxOf(size, pixels);
  const [frame, setFrame] = useState({ src, broken: false });
  // A refetch may put another character in the same row: the fresh file deserves
  // a fresh try rather than the broken state of the previous one.
  if (frame.src !== src) setFrame({ src, broken: false });

  if (!src || frame.broken) {
    return (
      <span
        aria-hidden
        data-identity-icon="missing"
        className="block shrink-0 rounded border border-dashed border-slate-700 bg-slate-800/40"
        style={{ width: box.width, height: box.height }}
      />
    );
  }

  return (
    <img
      src={src}
      alt=""
      aria-hidden
      width={box.width}
      height={box.height}
      loading="lazy"
      decoding="async"
      onError={() => setFrame({ src, broken: true })}
      className="shrink-0 rounded border border-slate-700 object-cover"
    />
  );
}

// The props make one of the two boxes required, so a call that passes neither is
// a bug in its caller; a 0×0 frame is what such a bug deserves, and the text
// beside it still reads.
function boxOf(size: IconSize | undefined, pixels: IconBox | undefined): IconBox {
  if (pixels) return pixels;
  return size ? { width: ICON_PIXELS[size], height: ICON_PIXELS[size] } : { width: 0, height: 0 };
}
