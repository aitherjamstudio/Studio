import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';

export const ADMIN_EMAIL = 'aitherjamstudio@gmail.com';

const firebaseConfig = {
  apiKey: 'AIzaSyAQTwMf25eL7R8y5TDkwzTIseWKk5S0Tb4',
  authDomain: 'studio-e5500.firebaseapp.com',
  projectId: 'studio-e5500',
  storageBucket: 'studio-e5500.firebasestorage.app',
  messagingSenderId: '819666626242',
  appId: '1:819666626242:web:42401bc4f622a55777fd5b',
};

export const firebaseApp = initializeApp(firebaseConfig);

export const auth = getAuth(firebaseApp);

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export const firestore = initializeFirestore(firebaseApp, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager(),
  }),
});
