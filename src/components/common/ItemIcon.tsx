import type { ReactElement, ReactNode } from 'react';
import { LaptopIcon } from './Icons';
import { PASSIVE_SHAPES } from './passiveShapes';
import { WEAPON_SHAPES } from './weaponShapes';

/** Props for `ItemIcon`. */
interface ItemIconProps {
  /** A weapon or passive id. */
  readonly id: string;
  readonly className?: string;
}

/**
 * Wraps icon shapes in the shared 64x64 canvas.
 *
 * @param props - The shapes and classes.
 * @param props.children - The drawn shapes.
 * @param props.className - Size classes.
 * @returns An SVG element.
 */
function Frame({
  children,
  className,
}: {
  readonly children: ReactNode;
  readonly className?: string;
}): ReactElement {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {children}
    </svg>
  );
}

/**
 * The icon for a weapon or passive, drawn in the same gradient-free ink-and-fill style as the rest
 * of the HUD. Unknown ids draw a plain question tile so a missing icon is visible, not blank.
 *
 * @param props - The item id and optional size classes.
 * @param props.id - A weapon or passive id.
 * @param props.className - Size classes.
 * @returns The icon.
 */
export function ItemIcon({ id, className }: ItemIconProps): ReactElement {
  if (id === 'laptop') {
    return <LaptopIcon className={className} />;
  }
  const shape = WEAPON_SHAPES[id] ?? PASSIVE_SHAPES[id];
  return (
    <Frame className={className}>
      {shape ? (
        shape()
      ) : (
        <>
          <rect x="8" y="8" width="48" height="48" rx="10" fill="#2A3468" />
          <text x="32" y="43" textAnchor="middle" fontSize="32" fill="#EEF1FF">
            ?
          </text>
        </>
      )}
    </Frame>
  );
}
