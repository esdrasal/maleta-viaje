import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyDLr8t-Re9lowZysASjKKdIQwgC60Zts-A',
  authDomain: 'maleta-viaje.firebaseapp.com',
  projectId: 'maleta-viaje',
  storageBucket: 'maleta-viaje.firebasestorage.app',
  messagingSenderId: '900979221213',
  appId: '1:900979221213:web:ca5fe9dd146d127a4e7134',
}

const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const db = getFirestore(app)
export const googleProvider = new GoogleAuthProvider()
