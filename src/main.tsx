/**
 * Punto de entrada: carga los estilos globales, empieza a escuchar la oferta de instalación de
 * la PWA (llega muy pronto, antes de que React monte las páginas) y monta la app en #root.
 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { iniciarCapturaInstalacion } from './lib/pwa-install';
import './styles/index.css';

iniciarCapturaInstalacion();

const raiz = document.getElementById('root');
if (!raiz) throw new Error('No se encontró el elemento #root en index.html');

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
