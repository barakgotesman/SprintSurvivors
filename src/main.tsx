import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app';
import '@/assets';
import { assert } from '@/lib';
import './index.css';

/**
 * Mounts the React app into the page's root element. While developing, adding `?play` to the URL
 * opens the game playground instead; the playground is a dynamic import so production builds
 * never contain it.
 *
 * @throws {Error} When `index.html` has no `#root` element.
 */
function mount(): void {
  const container = document.getElementById('root');
  assert(container, 'index.html must contain a #root element');
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('play')) {
    import('@/dev')
      .then(({ Playground }) => Playground.start(container))
      .catch((error: unknown) => {
        container.textContent = `Playground failed to start: ${String(error)}`;
      });
    return;
  }
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

mount();
