import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { iniciarTema } from './services/tema';

iniciarTema();

// Fonte Poppins (fora do caminho crítico da primeira pintura)
const fonte = document.createElement('link');
fonte.rel = 'stylesheet';
fonte.href = 'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap';
document.head.appendChild(fonte);

const container = document.getElementById('root');
const root = createRoot(container!);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

/** Tela splash: fica visível por um tempo mínimo e some com fade quando o app já montou. */
const TEMPO_MINIMO_SPLASH = 1200;
const esconderSplash = () => {
  const splash = document.getElementById('dl-splash');
  if (!splash) return;
  const restante = Math.max(0, TEMPO_MINIMO_SPLASH - performance.now());
  window.setTimeout(() => {
    splash.classList.add('dl-splash--saindo');
    window.setTimeout(() => splash.remove(), 500);
  }, restante);
};
esconderSplash();
