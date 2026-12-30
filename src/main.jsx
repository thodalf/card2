import React from 'react'
import ReactDOM from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import App from './App.jsx'
import { initI18n } from './i18n.js'
import { applyMotion } from './motion.js'
import { kpiOpen } from './kpi.js'
import './index.css'

// Applies a newly-deployed version as soon as it's detected instead of waiting
// for the user to manually "Vider le cache & recharger" or for the browser's
// own (infrequent) service-worker update check — onNeedRefresh fires once a
// new SW has finished installing, and updateSW(true) skips waiting + reloads.
// The periodic registration.update() call is what actually notices a new
// deployment while the tab stays open on a single long-lived session.
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh(){ updateSW(true) },
  onRegisteredSW(_url, registration){
    if(registration) setInterval(()=>registration.update(), 60_000)
  },
})

// (in another language than French the dictionary is fetched first: see i18n.js)
applyMotion()
// (before the game writes anything on the device: a device that holds nothing yet is a new one, see kpi.js)
kpiOpen()
const root = ReactDOM.createRoot(document.getElementById('root'))
initI18n().finally(() => root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
))
