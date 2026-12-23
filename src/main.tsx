import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app';
import '@/assets';
import { assert } from '@/lib';
import './index.css';

/**
 * Mounts the React app into the page's root element.
 *
 * @throws {Error} When `index.html` has no `#root` element.
 */
function mount(): void {
  const container = document.getElementById('root');
  assert(container, 'index.html must contain a #root element');
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

mount();
