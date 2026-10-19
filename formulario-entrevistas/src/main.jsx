import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';

/**
 * PUNTO DE ENTRADA PRINCIPAL (main.jsx)
 * 
 * 1. createRoot: Conecta React con el elemento <div id="root"> del index.html.
 * 2. StrictMode: Activa revisiones adicionales en desarrollo para detectar malas prácticas.
 * 3. BrowserRouter: Habilita el enrutamiento (rutas por URL) en toda la aplicación.
 */
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);
