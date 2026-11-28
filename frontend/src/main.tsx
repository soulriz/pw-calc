import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { TeamsMock } from './components/TeamsMock';
import './index.css';

// a pasted share link only changes the hash: start again so it opens read-only
window.addEventListener('hashchange', () => location.reload());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.hash === '#teams' ? <TeamsMock /> : <App />}
  </StrictMode>,
);
