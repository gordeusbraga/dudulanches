import { deleteApp, initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User
} from 'firebase/auth';
import { environment } from '../environments/environment';
import { auth, firebaseConfigurado, ligarEmulador } from './firebase';

/**
 * Serviço de autenticação: entrar, sair, criar a conta do administrador
 * e criar as contas dos funcionários (feito pelo administrador).
 */

export interface Credenciais {
  email: string;
  senha: string;
  nome?: string;
}

export type ResultadoAuth =
  | { ok: true; user: User }
  | { ok: false; erro: string; codigo: string };

const MENSAGENS: Record<string, string> = {
  'auth/invalid-email': 'E-mail inválido.',
  'auth/missing-password': 'Informe a senha.',
  'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres.',
  'auth/email-already-in-use': 'Já existe uma conta com este e-mail.',
  'auth/invalid-credential': 'E-mail ou senha incorretos.',
  'auth/wrong-password': 'E-mail ou senha incorretos.',
  'auth/user-not-found': 'E-mail ou senha incorretos.',
  'auth/user-disabled': 'Esta conta foi desativada.',
  'auth/too-many-requests': 'Muitas tentativas. Aguarde um pouco e tente de novo.',
  'auth/network-request-failed': 'Sem conexão com a internet.',
  'auth/operation-not-allowed': 'Login por e-mail/senha não está habilitado no Firebase.'
};

const falha = (e: unknown): ResultadoAuth => {
  const codigo = (e as { code?: string })?.code ?? '';
  return {
    ok: false,
    codigo,
    erro: MENSAGENS[codigo] ?? 'Não foi possível concluir. Tente novamente.'
  };
};

const semConfig: ResultadoAuth = {
  ok: false,
  codigo: 'sem-config',
  erro: 'Firebase ainda não configurado (src/environments/environment.ts).'
};

export const registrar = async ({ email, senha, nome }: Credenciais): Promise<ResultadoAuth> => {
  if (!firebaseConfigurado) return semConfig;
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email.trim(), senha);
    if (nome?.trim()) await updateProfile(user, { displayName: nome.trim() });
    return { ok: true, user };
  } catch (e) {
    return falha(e);
  }
};

export const entrar = async ({ email, senha }: Credenciais): Promise<ResultadoAuth> => {
  if (!firebaseConfigurado) return semConfig;
  try {
    const { user } = await signInWithEmailAndPassword(auth, email.trim(), senha);
    return { ok: true, user };
  } catch (e) {
    return falha(e);
  }
};

export const sair = () => signOut(auth);

/**
 * Cria a conta de login de um funcionário sem deslogar o administrador.
 * O SDK web troca a sessão atual quando cria um usuário, então a criação acontece
 * numa segunda instância do Firebase, só em memória, que é descartada em seguida.
 */
export const criarContaDeFuncionario = async ({
  email,
  senha,
  nome
}: Credenciais): Promise<{ ok: true; uid: string } | { ok: false; erro: string }> => {
  if (!firebaseConfigurado) return semConfig as { ok: false; erro: string };
  const appTemporario = initializeApp(environment.firebase, `cadastro-${Date.now()}`);
  try {
    const authTemporario = getAuth(appTemporario);
    ligarEmulador(authTemporario);
    await setPersistence(authTemporario, inMemoryPersistence);
    const { user } = await createUserWithEmailAndPassword(authTemporario, email.trim(), senha);
    if (nome?.trim()) await updateProfile(user, { displayName: nome.trim() });
    await signOut(authTemporario);
    return { ok: true, uid: user.uid };
  } catch (e) {
    const r = falha(e);
    return { ok: false, erro: r.ok ? '' : r.erro };
  } finally {
    await deleteApp(appTemporario).catch(() => undefined);
  }
};

/** Envia ao funcionário o e-mail do Firebase para criar uma nova senha. */
export const enviarRedefinicaoDeSenha = async (email: string) => {
  try {
    await sendPasswordResetEmail(auth, email.trim());
    return { ok: true as const };
  } catch (e) {
    const r = falha(e);
    return { ok: false as const, erro: r.ok ? '' : r.erro };
  }
};
