import { GoogleAuthProvider, signInWithPopup, signOut as _signOut } from 'firebase/auth'
import { auth } from './app'

const provider = new GoogleAuthProvider()
// Always show the account picker, so you never sign in with the wrong Google account by accident.
provider.setCustomParameters({ prompt: 'select_account' })

export function signInWithGoogle() {
  return signInWithPopup(auth, provider)
}

export function signOut() {
  return _signOut(auth)
}
