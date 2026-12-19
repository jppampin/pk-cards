import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createAppContainer } from './app/container';
import { App } from './ui/App';
import { GameProvider } from './ui/context/GameContext';
import './ui/styles/index.css';

const container = createAppContainer();
const rootEl = document.getElementById('root');

if (!rootEl) {
  throw new Error('No se encontró el elemento #root en index.html');
}

createRoot(rootEl).render(
  <StrictMode>
    <GameProvider container={container}>
      <App />
    </GameProvider>
  </StrictMode>,
);
