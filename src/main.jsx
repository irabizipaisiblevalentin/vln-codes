import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { IDENTITY, configureSiteUrl } from './config/vln.js'
import { configureAssetPack } from './config/assets.js'

// Runtime overrides from Vite env (see .env.example)
configureSiteUrl(import.meta.env.VITE_SITE_URL)
configureAssetPack(import.meta.env.VITE_ASSET_PACK)

// --- Console Signature ---
if (typeof window !== 'undefined') {
  console.log(
    `%c ${IDENTITY.brand} %c ${IDENTITY.name.toUpperCase()} %c`,
    'background: #111; color: #fff; padding: 5px 10px; font-weight: bold; border-radius: 3px 0 0 3px;',
    'background: #f33; color: #fff; padding: 5px 10px; font-weight: bold; border-radius: 0 3px 3px 0;',
    'background: transparent'
  );
  console.log(
    `%c${IDENTITY.signature}`,
    'font-weight: bold; color: #f33; font-size: 14px;'
  );
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
