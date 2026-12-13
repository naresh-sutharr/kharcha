import { initializeApp } from "firebase/app";
import { initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyD3IEGtusP6MtVMSvA1e32BsFl_xG2sDOU",
  authDomain: "project-2f69f.firebaseapp.com",
  projectId: "project-2f69f",
  storageBucket: "project-2f69f.firebasestorage.app",
  messagingSenderId: "949858850463",
  appId: "1:949858850463:web:cb6e41046126783344b4aa",
  measurementId: "G-PZ69KB9PWZ"
};

const app = initializeApp(firebaseConfig);
// Same project & collections. Data is also kept on the device (IndexedDB), so the app opens
// with the last-synced data when there is no internet, and syncs again when it returns.
function makeDb() {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch {
    return getFirestore(app); // e.g. private mode / no IndexedDB → normal in-memory cache
  }
}
export const db = makeDb();
