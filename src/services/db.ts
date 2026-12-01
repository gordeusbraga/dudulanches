import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type Unsubscribe
} from 'firebase/firestore';
import { db } from './firebase';
import { mesasIniciais, pedidoDeExemplo, produtosIniciais } from '../data/seed';
import type { Comanda, ItemPedido, Mesa, Pedido, Produto, Usuario } from '../types';

/**
 * Camada de dados no Firestore. As telas não falam com o banco direto:
 * passam pelo AppContext, que usa as funções daqui.
 *
 * Coleções:
 *   config/sistema          → existe depois que o administrador configura o sistema
 *   contadores/sequencias   → último número de comanda e de pedido
 *   usuarios/{uid}          → perfil de cada conta do Firebase Authentication
 *   mesas, produtos, comandas, pedidos
 */

const refConfig = doc(db, 'config', 'sistema');
const refContadores = doc(db, 'contadores', 'sequencias');

/** Id gerado pelo próprio Firestore (funciona offline). */
export const novoId = (colecao: 'mesas' | 'produtos' | 'comandas' | 'pedidos') =>
  doc(collection(db, colecao)).id;

/** Id dos itens dentro de um pedido (não são documentos). */
const idItem = () => `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const agora = () => new Date().toISOString();

/** Tira o `id` do objeto: no Firestore ele é o nome do documento, não um campo. */
const semId = <T extends { id: string }>(obj: T): Omit<T, 'id'> => {
  const resto: Partial<T> = { ...obj };
  delete resto.id;
  return resto as Omit<T, 'id'>;
};

const comId = <T>(id: string, data: DocumentData) => ({ ...data, id }) as T;

/* -------------------------------- leitura -------------------------------- */

/**
 * true/false quando dá para saber; null quando está offline sem cache
 * (a tela de login então assume que o sistema já foi configurado).
 */
export const sistemaConfigurado = async (): Promise<boolean | null> => {
  try {
    return (await getDoc(refConfig)).exists();
  } catch {
    return null;
  }
};

export const ouvirUsuario = (
  uid: string,
  aoMudar: (usuario: Usuario | null, doCache: boolean) => void,
  aoFalhar: (e: unknown) => void
): Unsubscribe =>
  onSnapshot(
    doc(db, 'usuarios', uid),
    { includeMetadataChanges: true },
    (s) => aoMudar(s.exists() ? comId<Usuario>(s.id, s.data()) : null, s.metadata.fromCache),
    aoFalhar
  );

const ouvir = <T>(q: Query, aoMudar: (lista: T[]) => void, aoFalhar: (e: unknown) => void) =>
  onSnapshot(q, (s) => aoMudar(s.docs.map((d) => comId<T>(d.id, d.data()))), aoFalhar);

/** Quantos dias de comandas/pedidos encerrados o app mantém carregados. */
const DIAS_DE_HISTORICO = 60;

export interface Ouvintes {
  usuarios: (l: Usuario[]) => void;
  mesas: (l: Mesa[]) => void;
  produtos: (l: Produto[]) => void;
  comandas: (l: Comanda[]) => void;
  pedidos: (l: Pedido[]) => void;
  falha: (e: unknown) => void;
}

/** Liga as atualizações em tempo real de todas as coleções. Devolve a função que desliga. */
export const ouvirDados = (o: Ouvintes): Unsubscribe => {
  const limite = new Date(Date.now() - DIAS_DE_HISTORICO * 86400000).toISOString();

  // Comandas: as recentes + todas as abertas (mesmo que tenham sido abertas há muito tempo).
  let recentes: Comanda[] = [];
  let abertas: Comanda[] = [];
  const juntarComandas = () => {
    const mapa = new Map<string, Comanda>();
    [...recentes, ...abertas].forEach((c) => mapa.set(c.id, c));
    o.comandas([...mapa.values()]);
  };

  const desligar = [
    ouvir<Usuario>(collection(db, 'usuarios'), o.usuarios, o.falha),
    ouvir<Mesa>(collection(db, 'mesas'), o.mesas, o.falha),
    ouvir<Produto>(collection(db, 'produtos'), o.produtos, o.falha),
    ouvir<Comanda>(
      query(collection(db, 'comandas'), where('abertaEm', '>=', limite)),
      (l) => {
        recentes = l;
        juntarComandas();
      },
      o.falha
    ),
    ouvir<Comanda>(
      query(collection(db, 'comandas'), where('status', '==', 'aberta')),
      (l) => {
        abertas = l;
        juntarComandas();
      },
      o.falha
    ),
    ouvir<Pedido>(
      query(collection(db, 'pedidos'), where('criadoEm', '>=', limite)),
      o.pedidos,
      o.falha
    )
  ];
  return () => desligar.forEach((d) => d());
};

/* ------------------------------- cadastros ------------------------------- */
// setDoc/deleteDoc gravam primeiro no cache local: funcionam offline e sobem depois.

export const gravarMesa = (m: Mesa) => setDoc(doc(db, 'mesas', m.id), semId(m));
export const apagarMesa = (id: string) => deleteDoc(doc(db, 'mesas', id));

export const gravarProduto = (p: Produto) => setDoc(doc(db, 'produtos', p.id), semId(p));
export const apagarProduto = (id: string) => deleteDoc(doc(db, 'produtos', id));

export const gravarUsuario = (u: Usuario) => setDoc(doc(db, 'usuarios', u.id), semId(u));
export const apagarUsuario = (id: string) => deleteDoc(doc(db, 'usuarios', id));

/* --------------------------- comandas e pedidos --------------------------- */

/**
 * Abre uma comanda com o próximo número da sequência.
 * Usa transação para dois garçons nunca pegarem o mesmo número (precisa de internet).
 */
export const criarComanda = (mesaId: string, atendente: Usuario) =>
  runTransaction(db, async (tx) => {
    const contadores = await tx.get(refContadores);
    const numero = ((contadores.data()?.comanda as number | undefined) ?? 0) + 1;
    const comanda: Comanda = {
      id: novoId('comandas'),
      numero,
      mesaId,
      status: 'aberta',
      abertaEm: agora(),
      encerradaEm: null,
      atendenteId: atendente.id,
      atendenteNome: atendente.nome,
      desconto: 0
    };
    tx.set(refContadores, { comanda: numero }, { merge: true });
    tx.set(doc(db, 'comandas', comanda.id), semId(comanda));
    return comanda;
  });

export interface ItemSelecionado {
  produto: Produto;
  quantidade: number;
}

export const criarPedido = (comandaId: string, selecionados: ItemSelecionado[], observacao: string) =>
  runTransaction(db, async (tx) => {
    const refComanda = doc(db, 'comandas', comandaId);
    const [contadores, comanda] = await Promise.all([tx.get(refContadores), tx.get(refComanda)]);
    if (!comanda.exists() || comanda.data().status !== 'aberta') {
      throw new Error('comanda-fechada');
    }
    const numero = ((contadores.data()?.pedido as number | undefined) ?? 0) + 1;
    const itens: ItemPedido[] = selecionados.map(({ produto, quantidade }) => ({
      id: idItem(),
      produtoId: produto.id,
      nome: produto.nome,
      precoUnitario: produto.preco,
      quantidade,
      observacao,
      setor: produto.setor,
      status: 'pendente'
    }));
    const pedido: Pedido = {
      id: novoId('pedidos'),
      numero,
      comandaId,
      mesaId: comanda.data().mesaId as string,
      criadoEm: agora(),
      itens
    };
    tx.set(refContadores, { pedido: numero }, { merge: true });
    tx.set(doc(db, 'pedidos', pedido.id), semId(pedido));
    return pedido;
  });

/**
 * Avança o status de um item. Em transação porque cozinha e salão mexem
 * em itens diferentes do mesmo pedido ao mesmo tempo.
 */
export const avancarStatusDoItem = (
  pedidoId: string,
  itemId: string,
  proximo: (i: ItemPedido) => ItemPedido['status']
) =>
  runTransaction(db, async (tx) => {
    const ref = doc(db, 'pedidos', pedidoId);
    const s = await tx.get(ref);
    if (!s.exists()) return;
    const itens = (s.data().itens as ItemPedido[]).map((i) =>
      i.id === itemId ? { ...i, status: proximo(i) } : i
    );
    tx.update(ref, { itens });
  });

export const fecharComandas = (comandaIds: string[]) => {
  const lote = writeBatch(db);
  const quando = agora();
  comandaIds.forEach((id) =>
    lote.update(doc(db, 'comandas', id), { status: 'encerrada', encerradaEm: quando })
  );
  return lote.commit();
};

export const atualizarComanda = (id: string, dados: Partial<Omit<Comanda, 'id'>>) =>
  updateDoc(doc(db, 'comandas', id), dados);

/* ------------------------- configuração inicial -------------------------- */

/**
 * Primeiro acesso: a conta que configura o sistema vira administradora e o banco
 * recebe o cardápio, as mesas (livres) e uma mesa de exemplo com um pedido.
 */
export const configurarSistema = async (admin: Usuario) => {
  // 1) administrador + marca de sistema configurado (as regras só aceitam isso juntos)
  const passo1 = writeBatch(db);
  passo1.set(doc(db, 'usuarios', admin.id), semId(admin));
  passo1.set(refConfig, { adminUid: admin.id, configuradoEm: agora() });
  await passo1.commit();

  // 2) dados iniciais (agora gravados já como administrador)
  await gravarDadosIniciais(admin);
};

/**
 * Cardápio, mesas e a mesa de exemplo. Só grava se ainda não gravou (a marca é o
 * documento de contadores), então pode ser chamada de novo quando o administrador
 * entra: completa a configuração se o app foi fechado no meio dela.
 */
export const gravarDadosIniciais = async (admin: Usuario) => {
  if ((await getDocFromServer(refContadores)).exists()) return;
  const passo2 = writeBatch(db);

  const mesas: Mesa[] = mesasIniciais.map((m) => ({ ...m, id: novoId('mesas') }));
  mesas.forEach((m) => passo2.set(doc(db, 'mesas', m.id), semId(m)));

  const produtos: Produto[] = produtosIniciais.map((p) => ({ ...p, id: novoId('produtos') }));
  produtos.forEach((p) => passo2.set(doc(db, 'produtos', p.id), semId(p)));

  const mesaExemplo = mesas.find((m) => m.numero === pedidoDeExemplo.mesaNumero) ?? mesas[0];
  const abertaEm = new Date(Date.now() - 8 * 60000).toISOString();
  const comanda: Comanda = {
    id: novoId('comandas'),
    numero: 1,
    mesaId: mesaExemplo.id,
    status: 'aberta',
    abertaEm,
    encerradaEm: null,
    atendenteId: admin.id,
    atendenteNome: admin.nome,
    desconto: 0
  };
  const pedido: Pedido = {
    id: novoId('pedidos'),
    numero: 1,
    comandaId: comanda.id,
    mesaId: mesaExemplo.id,
    criadoEm: new Date(Date.now() - 6 * 60000).toISOString(),
    itens: pedidoDeExemplo.itens.flatMap(({ produto: nome, quantidade, observacao }) => {
      const p = produtos.find((x) => x.nome === nome);
      if (!p) return [];
      return [
        {
          id: idItem(),
          produtoId: p.id,
          nome: p.nome,
          precoUnitario: p.preco,
          quantidade,
          observacao,
          setor: p.setor,
          status: 'pendente' as const
        }
      ];
    })
  };
  passo2.set(doc(db, 'comandas', comanda.id), semId(comanda));
  passo2.set(doc(db, 'pedidos', pedido.id), semId(pedido));
  passo2.set(refContadores, { comanda: 1, pedido: 1 });

  await passo2.commit();
};
