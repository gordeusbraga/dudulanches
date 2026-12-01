import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  connectAuthEmulator,
  initializeAuth,
  indexedDBLocalPersistence,
  type Auth
} from 'firebase/auth';
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager
} from 'firebase/firestore';
import { environment } from '../environments/environment';

/** true quando as chaves reais do Firebase já foram coladas em environments/environment.ts */
export const firebaseConfigurado = !environment.firebase.apiKey.startsWith('COLE_AQUI');

/**
 * `npm run dev:emulador` liga esta flag (arquivo .env.emulador): o app passa a usar os
 * emuladores locais do Firebase em vez do projeto real. Bom para testar sem sujar o banco.
 */
export const usandoEmulador = import.meta.env.VITE_FIREBASE_EMULADOR === 'true';

export const firebaseApp = initializeApp(environment.firebase);

// Sessão persistida no aparelho: o usuário continua logado mesmo offline / em modo avião.
export const auth = initializeAuth(firebaseApp, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence]
});

/**
 * Banco de dados (Firestore) com cache local: as telas abrem com os últimos dados mesmo
 * sem internet, e as alterações feitas offline sobem quando a conexão volta.
 */
export const db = initializeFirestore(firebaseApp, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});

export const ligarEmulador = (a: Auth) => {
  if (usandoEmulador) connectAuthEmulator(a, 'http://127.0.0.1:9099', { disableWarnings: true });
};

ligarEmulador(auth);
if (usandoEmulador) connectFirestoreEmulator(db, '127.0.0.1', 8080);
