// Starts the offline helper. One reload the first time, so the helper serves the page itself.
(() => {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return
  navigator.serviceWorker.register('sw.js').catch(err => console.warn('Offline helper:', err))
  if (navigator.serviceWorker.controller && window.crossOriginIsolated) return
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (sessionStorage.getItem('soccercam-reloaded') || document.body.dataset.running === 'yes') return
    sessionStorage.setItem('soccercam-reloaded', '1')
    location.reload()
  })
})()
