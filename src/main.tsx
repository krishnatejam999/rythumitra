import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import { AppStoreProvider } from './store/AppStore'
import App from './App'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppStoreProvider>
      <App />
    </AppStoreProvider>
  </React.StrictMode>,
)

// PWA: register the service worker in production so the app is
// installable and works offline. Skipped in dev to keep HMR clean.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* offline support is progressive enhancement */
    })
  })
}
