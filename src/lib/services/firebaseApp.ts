import { initializeApp } from 'firebase/app'

/** Public by design: these values name the project. firestore.rules decides who can read and write. */
export const createFirebaseApp = () =>
  initializeApp({
    apiKey: 'AIzaSyCI1HCxZX88k7Htt0wTZLFN47NJ34-Ew8U',
    authDomain: 'dinnertime-a0d14.firebaseapp.com',
    projectId: 'dinnertime-a0d14',
    storageBucket: 'dinnertime-a0d14.firebasestorage.app',
    messagingSenderId: '336977821530',
    appId: '1:336977821530:web:07c0a496352fa74d077d63',
  })
