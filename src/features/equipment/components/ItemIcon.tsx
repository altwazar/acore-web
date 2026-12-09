import { useState } from 'react';
import { qualityColor } from '../item-colors';
import { CARD_ICON_SIZE, iconUrl, type IconSize } from '../model';

interface ItemIconProps {
  // The file name the API sent; the item may have none, which is not an error.
  icon: string | undefined;
  // The numeric quality of the item: it only tints the frame of the tile.
  quality?: number;
  size?: IconSize;
}

// The icon of an item, drawn from the client's MPQ export the deployment mounts
// under /images/ (see AGENTS.md). Nothing here depends on those files existing:
// an item without an icon, and a missing file, leave a blank frame of the same
// size, and the tile keeps every word the API sent. alt is empty on purpose — the
// name of the item stands next to the picture as text, so the picture is
// decoration for a reader who hears the tile.
export function ItemIcon({ icon, quality, size = CARD_ICON_SIZE }: ItemIconProps) {
  const src = icon === undefined ? undefined : iconUrl(icon, size);
  const [frame, setFrame] = useState({ src, broken: false });
  // A refetch may put another item in the same tile; the fresh file deserves a
  // fresh try instead of inheriting the broken state of the previous one.
  if (frame.src !== src) setFrame({ src, broken: false });

  const color = quality === undefined ? undefined : qualityColor(quality);
  if (!src || frame.broken) {
    return (
      <span
        aria-hidden
        data-item-icon="missing"
        className="block h-14 w-14 shrink-0 rounded border border-dashed border-slate-700 bg-slate-800/40"
        style={color ? { borderColor: color } : undefined}
      />
    );
  }

  return (
    <img
      src={src}
      alt=""
      width={56}
      height={56}
      loading="lazy"
      decoding="async"
      onError={() => setFrame({ src, broken: true })}
      className="h-14 w-14 shrink-0 rounded border border-slate-700 object-cover"
      style={color ? { borderColor: color } : undefined}
    />
  );
}
