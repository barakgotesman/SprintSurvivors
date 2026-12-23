import type { ReactElement } from 'react';
import { MenuScreen } from '@/features/menu';

/**
 * Composition root. Keeps no game rules; later phases add routing and providers here.
 *
 * @returns The current screen.
 */
export function App(): ReactElement {
  return <MenuScreen />;
}
