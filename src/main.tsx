import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/nunito';
import './index.css';
import App from './App';
import { GameProvider } from './store/GameProvider';
import { initPwa } from './pwa/pwa';

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

initPwa();

createRoot(root).render(
  <StrictMode>
    <GameProvider>
      <App />
    </GameProvider>
  </StrictMode>,
);
