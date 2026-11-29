import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'
import { getStorage } from 'firebase/storage'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

const firebaseConfig = {
  apiKey:            import.meta.env.FIREBASE_API_KEY,
  authDomain:        import.meta.env.FIREBASE_AUTH_DOMAIN,
  projectId:         import.meta.env.FIREBASE_PROJECT_ID,
  storageBucket:     import.meta.env.FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.FIREBASE_MESSAGING_SENDER_ID,
  appId:             import.meta.env.FIREBASE_APP_ID,
  measurementId:     import.meta.env.FIREBASE_MEASUREMENT_ID,
}

if (import.meta.env.DEV && !import.meta.env.FIREBASE_API_KEY) {
  console.warn('[Firebase] Config not found. Copy .env.example to .env and fill in your project values.')
}

export const app     = initializeApp(firebaseConfig)

// App Check guards the contact form's sendMessage function. It is started only where it is needed
// (the Contact page and the admin), because once running, Firebase holds every read until the
// reCAPTCHA check finishes, about three seconds of blank page on first load. Public reads do not need it.
const appCheckKey = import.meta.env.FIREBASE_APPCHECK_SITE_KEY
let appCheckStarted = false
export function ensureAppCheck() {
  if (appCheckStarted || !appCheckKey) return
  appCheckStarted = true
  // FIREBASE_APPCHECK_DEBUG_TOKEN (local dev only): empty or false = off, true = print a new debug
  // token in the browser console to register in App Check, anything else = that registered token.
  // Read only inside the DEV check, so a local production build never ships the token.
  if (import.meta.env.DEV) {
    const debugToken = String(import.meta.env.FIREBASE_APPCHECK_DEBUG_TOKEN ?? '').trim()
    if (debugToken && debugToken !== 'false') self.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken === 'true' ? true : debugToken
  }
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(appCheckKey), isTokenAutoRefreshEnabled: true })
}

// firestore.rules (in the Lientjie-Petsitting repo) refuses public list queries without a limit up to this.
export const PUBLIC_LIST_LIMIT = 500

export const db      = getFirestore(app)
export const auth    = getAuth(app)
export const storage = getStorage(app)
