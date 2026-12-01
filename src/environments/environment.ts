/**
 * Configuração do Firebase (Console → Configurações do projeto → Seus apps → Web).
 * Essas chaves do app Web são públicas por natureza; a segurança fica nas regras do Firebase.
 */
export const environment = {
  production: import.meta.env.PROD,
  firebase: {
    apiKey: 'AIzaSyD6A5U2HQhqXRLPokPoyjBCZgE-uDiAIh4',
    authDomain: 'dudulanches-9dc6d.firebaseapp.com',
    projectId: 'dudulanches-9dc6d',
    storageBucket: 'dudulanches-9dc6d.firebasestorage.app',
    messagingSenderId: '376076894023',
    appId: '1:376076894023:web:c0a8c826966eb848489662'
  }
};
