import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/600.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel-decorative/400.css';
import '@fontsource/cinzel-decorative/700.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/700.css';
import './index.css';
import { TEXTURES } from './utils/assets';
import App from './App';

if (typeof document !== 'undefined') {
  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--tex-oak', `url("${TEXTURES.oak}")`);
  rootStyle.setProperty('--tex-leather', `url("${TEXTURES.leather}")`);
  rootStyle.setProperty('--tex-parchment', `url("${TEXTURES.parchment}")`);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (
  import.meta.env.PROD &&
  typeof navigator !== 'undefined' &&
  'serviceWorker' in navigator &&
  window.location.protocol.startsWith('http')
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
