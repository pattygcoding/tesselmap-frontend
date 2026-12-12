import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { t } from './i18n';

document.title = t('app.title');
const descriptionMeta = document.querySelector('meta[name="description"]');
if (descriptionMeta) descriptionMeta.setAttribute('content', t('app.description'));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
