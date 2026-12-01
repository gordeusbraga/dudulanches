import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useIonToast } from '@ionic/react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import type {
  AppData,
  Comanda,
  ItemPedido,
  Mesa,
  Pedido,
  PerfilUsuario,
  Produto,
  Setor,
  StatusItem,
  Usuario
} from '../types';
import { auth, firebaseConfigurado } from '../services/firebase';
import {
  criarContaDeFuncionario,
  entrar,
  registrar,
  sair as sairDoFirebase,
  type Credenciais
} from '../services/auth';
import {
  apagarMesa,
  apagarProduto,
  apagarUsuario,
  avancarStatusDoItem,
  configurarSistema as gravarConfiguracaoInicial,
  gravarDadosIniciais,
  criarComanda,
  criarPedido,
  fecharComandas,
  gravarMesa,
  gravarProduto,
  gravarUsuario,
  ouvirDados,
  ouvirUsuario
} from '../services/db';
import { hojeLocal, mesmoDia } from '../utils/format';

export const PERFIS: Record<PerfilUsuario, string> = {
  garcom: 'Garçom / Atendente',
  cozinha: 'Funcionário da Cozinha',
  salao: 'Funcionário do Salão',
  admin: 'Administrador'
};

/** Usado na tela de edição de usuário. */
export const PERMISSOES: Record<PerfilUsuario, { texto: string; permitido: boolean }[]> = {
  garcom: [
    { texto: 'Abrir e encerrar comandas', permitido: true },
    { texto: 'Registrar pedidos nas mesas', permitido: true },
    { texto: 'Ver o histórico de comandas', permitido: true },
    { texto: 'Editar produtos, mesas e usuários', permitido: false }
  ],
  cozinha: [
    { texto: 'Ver a fila da cozinha', permitido: true },
    { texto: 'Atualizar o preparo dos itens', permitido: true },
    { texto: 'Abrir e encerrar comandas', permitido: false },
    { texto: 'Editar produtos, mesas e usuários', permitido: false }
  ],
  salao: [
    { texto: 'Ver a fila do salão', permitido: true },
    { texto: 'Atualizar o atendimento dos itens', permitido: true },
    { texto: 'Abrir e encerrar comandas', permitido: false },
    { texto: 'Editar produtos, mesas e usuários', permitido: false }
  ],
  admin: [
    { texto: 'Abrir e encerrar comandas', permitido: true },
    { texto: 'Gerenciar produtos, cardápio e mesas', permitido: true },
    { texto: 'Gerenciar usuários e perfis', permitido: true },
    { texto: 'Ver relatórios de todo o período', permitido: true }
  ]
};

/** Quais perfis entram em cada tela (o menu e as rotas usam esta tabela). */
export const ACESSO: Record<string, PerfilUsuario[]> = {
  '/mesas': ['garcom', 'admin'],
  '/comandas': ['garcom', 'admin'],
  '/novo-pedido': ['garcom', 'admin'],
  '/historico': ['garcom', 'admin'],
  '/cozinha': ['cozinha', 'admin'],
  '/salao': ['salao', 'admin'],
  '/produtos': ['admin'],
  '/mesas-cadastro': ['admin'],
  '/usuarios': ['admin'],
  '/relatorios': ['admin']
};

export const pode = (perfil: PerfilUsuario | undefined, rota: string) =>
  !!perfil && (ACESSO[rota] ?? []).includes(perfil);

/** Primeira tela de cada perfil depois do login. */
export const inicioDoPerfil = (perfil: PerfilUsuario | undefined) =>
  perfil === 'cozinha' ? '/cozinha' : perfil === 'salao' ? '/salao' : '/mesas';

/** Ordem em que o item avança nas filas. */
export const PROXIMO_STATUS: Record<StatusItem, StatusItem | null> = {
  pendente: 'preparo',
  preparo: 'pronto',
  pronto: 'entregue',
  entregue: null
};

export interface ItemDaFila {
  pedido: Pedido;
  item: ItemPedido;
  mesa: Mesa | undefined;
}

export interface NovoUsuario {
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  cor: string;
}

type Resultado = { ok: true } | { ok: false; erro: string };

interface AppContextValor {
  dados: AppData;
  sessao: Usuario | null;
  /** Esperando o Firebase dizer quem está logado (ou o cadastro da conta). */
  carregando: boolean;
  /** Só a primeira verificação, na abertura do app. */
  iniciando: boolean;
  /** Mensagem para a tela de login quando a conta não pode entrar. */
  avisoAcesso: string | null;
  limparAviso: () => void;

  // autenticação
  configurarSistema: (c: Credenciais & { nome: string }) => Promise<Resultado>;
  sair: () => Promise<void>;

  // consultas
  mesa: (mesaId: string) => Mesa | undefined;
  comanda: (comandaId: string) => Comanda | undefined;
  produto: (produtoId: string) => Produto | undefined;
  usuario: (usuarioId: string) => Usuario | undefined;
  comandasDaMesa: (mesaId: string, status?: Comanda['status']) => Comanda[];
  pedidosDaComanda: (comandaId: string) => Pedido[];
  itensDaComanda: (comandaId: string) => ItemPedido[];
  totalComanda: (comandaId: string) => number;
  totalMesa: (mesaId: string) => number;
  mesaOcupada: (mesaId: string) => boolean;
  filaDoSetor: (setor: Setor) => ItemDaFila[];
  resumoDoTurno: () => { comandas: number; vendido: number; abertas: number };

  // comandas e pedidos
  abrirComanda: (mesaId: string) => Promise<Comanda | null>;
  encerrarComanda: (comandaId: string) => void;
  encerrarMesa: (mesaId: string) => void;
  registrarPedido: (
    comandaId: string,
    itens: { produtoId: string; quantidade: number }[],
    observacao: string
  ) => Promise<Pedido | null>;
  avancarItem: (pedidoId: string, itemId: string) => void;

  // cadastros
  salvarProduto: (produto: Produto) => void;
  excluirProduto: (produtoId: string) => void;
  salvarMesa: (mesa: Mesa) => void;
  excluirMesa: (mesaId: string) => void;
  cadastrarUsuario: (novo: NovoUsuario) => Promise<Resultado>;
  salvarUsuario: (usuario: Usuario) => void;
  excluirUsuario: (usuarioId: string) => void;
}

const VAZIO: AppData = { usuarios: [], produtos: [], mesas: [], comandas: [], pedidos: [] };

const AppContext = createContext<AppContextValor | null>(null);

/** Traduz os erros do Firestore para o funcionário. */
const mensagemDeErro = (e: unknown) => {
  const codigo = (e as { code?: string })?.code ?? (e as Error)?.message ?? '';
  if (codigo === 'comanda-fechada') return 'Esta comanda já foi encerrada.';
  if (codigo === 'permission-denied') return 'Seu perfil não tem permissão para isso.';
  if (codigo === 'unavailable' || codigo === 'failed-precondition' || codigo === 'deadline-exceeded')
    return 'Sem conexão. Essa ação precisa de internet.';
  return 'Não foi possível salvar. Tente novamente.';
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mostrarToast] = useIonToast();
  const [dados, setDados] = useState<AppData>(VAZIO);
  const [contaFirebase, setContaFirebase] = useState<User | null>(null);
  const [sessao, setSessao] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [iniciando, setIniciando] = useState(true);
  const [avisoAcesso, setAvisoAcesso] = useState<string | null>(null);
  /** Durante o primeiro acesso a conta ainda não tem cadastro: não pode ser barrada. */
  const configurando = useRef(false);

  const avisar = useCallback(
    (e: unknown) => {
      console.error(e);
      mostrarToast({ message: mensagemDeErro(e), duration: 2600, position: 'top', color: 'danger' });
    },
    [mostrarToast]
  );

  /* ------------------------------ autenticação --------------------------- */

  useEffect(() => {
    if (!carregando) setIniciando(false);
  }, [carregando]);

  useEffect(() => {
    if (!firebaseConfigurado) {
      setCarregando(false);
      return;
    }
    return onAuthStateChanged(auth, (user) => {
      setContaFirebase(user);
      if (!user) {
        setSessao(null);
        setCarregando(false);
      } else {
        setCarregando(true);
      }
    });
  }, []);

  // Conta do Firebase → cadastro em usuarios/{uid} (perfil, ativo...)
  useEffect(() => {
    if (!contaFirebase) return;
    const barrar = (mensagem: string) => {
      setAvisoAcesso(mensagem);
      setSessao(null);
      void sairDoFirebase();
    };
    return ouvirUsuario(
      contaFirebase.uid,
      (u, doCache) => {
        // Primeiro acesso: a sessão só é liberada quando a configuração termina no servidor.
        if (configurando.current) return;
        if (u) {
          if (!u.ativo) return barrar('Seu usuário está desativado. Fale com o administrador.');
          setSessao(u);
          setCarregando(false);
          return;
        }
        if (doCache || configurando.current) return; // espera a resposta do servidor
        barrar('Esta conta não tem acesso ao sistema. Peça ao administrador para cadastrar você.');
      },
      (e) => {
        avisar(e);
        setCarregando(false);
      }
    );
  }, [contaFirebase, avisar]);

  // Dados em tempo real, só depois que a conta foi liberada.
  const sessaoId = sessao?.id;
  const [tentativa, setTentativa] = useState(0);
  useEffect(() => {
    if (!sessaoId) {
      setDados(VAZIO);
      setTentativa(0);
      return;
    }
    let tentarDeNovo: number | undefined;
    const desligar = ouvirDados({
      usuarios: (usuarios) =>
        setDados((d) => ({ ...d, usuarios: usuarios.sort((a, b) => a.nome.localeCompare(b.nome)) })),
      mesas: (mesas) => setDados((d) => ({ ...d, mesas: mesas.sort((a, b) => a.numero - b.numero) })),
      produtos: (produtos) =>
        setDados((d) => ({ ...d, produtos: produtos.sort((a, b) => a.nome.localeCompare(b.nome)) })),
      comandas: (comandas) => setDados((d) => ({ ...d, comandas })),
      pedidos: (pedidos) => setDados((d) => ({ ...d, pedidos })),
      falha: (e) => {
        // Ao sair, os ouvintes podem receber "sem permissão" antes de serem desligados.
        if (!auth.currentUser) return;
        // Cadastro recém-criado/reativado pode demorar um instante para valer nas regras:
        // um ouvinte negado é encerrado pelo Firestore, então liga tudo de novo.
        if ((e as { code?: string })?.code === 'permission-denied' && tentativa < 3) {
          window.clearTimeout(tentarDeNovo);
          tentarDeNovo = window.setTimeout(() => setTentativa((t) => t + 1), 1500);
          return;
        }
        avisar(e);
      }
    });
    return () => {
      window.clearTimeout(tentarDeNovo);
      desligar();
    };
  }, [sessaoId, tentativa, avisar]);

  // Administrador entrando: completa a configuração inicial se ela ficou pela metade.
  const ehAdmin = sessao?.perfil === 'admin';
  useEffect(() => {
    if (!ehAdmin || !sessao) return;
    gravarDadosIniciais(sessao).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ehAdmin, sessaoId]);

  const configurarSistema = useCallback(
    async ({ nome, email, senha }: Credenciais & { nome: string }): Promise<Resultado> => {
      configurando.current = true;
      setAvisoAcesso(null);
      try {
        let r = await registrar({ nome, email, senha });
        // Conta criada antes (por exemplo num teste): entra com ela e segue a configuração.
        if (!r.ok && r.codigo === 'auth/email-already-in-use') r = await entrar({ email, senha });
        if (!r.ok) return { ok: false, erro: r.erro };

        const admin: Usuario = {
          id: r.user.uid,
          nome: nome.trim(),
          email: r.user.email ?? email.trim(),
          perfil: 'admin',
          ativo: true,
          criadoEm: hojeLocal(),
          cor: '#6114BE'
        };
        try {
          await gravarConfiguracaoInicial(admin);
          configurando.current = false;
          setSessao(admin);
          setCarregando(false);
          return { ok: true };
        } catch (e) {
          console.error(e);
          await sairDoFirebase();
          return {
            ok: false,
            erro:
              (e as { code?: string })?.code === 'permission-denied'
                ? 'O sistema já foi configurado por outra conta. Entre com o seu login.'
                : mensagemDeErro(e)
          };
        }
      } finally {
        configurando.current = false;
      }
    },
    []
  );

  const sair = useCallback(async () => {
    setSessao(null);
    if (firebaseConfigurado) await sairDoFirebase();
  }, []);

  const limparAviso = useCallback(() => setAvisoAcesso(null), []);

  /* -------------------------------- consultas ---------------------------- */

  const mesa = useCallback((id: string) => dados.mesas.find((m) => m.id === id), [dados.mesas]);
  const comanda = useCallback(
    (id: string) => dados.comandas.find((c) => c.id === id),
    [dados.comandas]
  );
  const produto = useCallback(
    (id: string) => dados.produtos.find((p) => p.id === id),
    [dados.produtos]
  );
  const usuario = useCallback(
    (id: string) => dados.usuarios.find((u) => u.id === id),
    [dados.usuarios]
  );

  const comandasDaMesa = useCallback(
    (mesaId: string, status?: Comanda['status']) =>
      dados.comandas
        .filter((c) => c.mesaId === mesaId && (!status || c.status === status))
        .sort((a, b) => a.numero - b.numero),
    [dados.comandas]
  );

  const pedidosDaComanda = useCallback(
    (comandaId: string) =>
      dados.pedidos
        .filter((p) => p.comandaId === comandaId)
        .sort((a, b) => a.numero - b.numero),
    [dados.pedidos]
  );

  const itensDaComanda = useCallback(
    (comandaId: string) => pedidosDaComanda(comandaId).flatMap((p) => p.itens),
    [pedidosDaComanda]
  );

  const totalComanda = useCallback(
    (comandaId: string) =>
      itensDaComanda(comandaId).reduce((s, i) => s + i.precoUnitario * i.quantidade, 0),
    [itensDaComanda]
  );

  const comandasAbertasDaMesa = useCallback(
    (mesaId: string) => dados.comandas.filter((c) => c.mesaId === mesaId && c.status === 'aberta'),
    [dados.comandas]
  );

  const mesaOcupada = useCallback(
    (mesaId: string) => comandasAbertasDaMesa(mesaId).length > 0,
    [comandasAbertasDaMesa]
  );

  const totalMesa = useCallback(
    (mesaId: string) =>
      comandasAbertasDaMesa(mesaId).reduce((s, c) => s + totalComanda(c.id), 0),
    [comandasAbertasDaMesa, totalComanda]
  );

  const filaDoSetor = useCallback(
    (setor: Setor): ItemDaFila[] =>
      dados.pedidos
        .filter((p) => dados.comandas.find((c) => c.id === p.comandaId)?.status === 'aberta')
        .flatMap((pedido) =>
          pedido.itens
            .filter((item) => item.setor === setor)
            .map((item) => ({ pedido, item, mesa: dados.mesas.find((m) => m.id === pedido.mesaId) }))
        )
        .sort((a, b) => a.pedido.criadoEm.localeCompare(b.pedido.criadoEm)),
    [dados.pedidos, dados.comandas, dados.mesas]
  );

  const resumoDoTurno = useCallback(() => {
    const doDia = dados.comandas.filter((c) => mesmoDia(c.abertaEm));
    return {
      comandas: doDia.length,
      vendido: doDia
        .filter((c) => c.status === 'encerrada')
        .reduce((s, c) => s + totalComanda(c.id) - c.desconto, 0),
      abertas: dados.comandas.filter((c) => c.status === 'aberta').length
    };
  }, [dados.comandas, totalComanda]);

  /* --------------------------- comandas e pedidos ------------------------ */

  const abrirComanda = useCallback(
    async (mesaId: string) => {
      if (!sessao) return null;
      try {
        return await criarComanda(mesaId, sessao);
      } catch (e) {
        avisar(e);
        return null;
      }
    },
    [sessao, avisar]
  );

  const encerrarComanda = useCallback(
    (comandaId: string) => {
      fecharComandas([comandaId]).catch(avisar);
    },
    [avisar]
  );

  const encerrarMesa = useCallback(
    (mesaId: string) => {
      const ids = comandasAbertasDaMesa(mesaId).map((c) => c.id);
      if (ids.length > 0) fecharComandas(ids).catch(avisar);
    },
    [comandasAbertasDaMesa, avisar]
  );

  const registrarPedido = useCallback(
    async (
      comandaId: string,
      selecionados: { produtoId: string; quantidade: number }[],
      observacao: string
    ) => {
      const itens = selecionados.flatMap((s) => {
        const p = dados.produtos.find((x) => x.id === s.produtoId);
        return p && s.quantidade > 0 ? [{ produto: p, quantidade: s.quantidade }] : [];
      });
      if (itens.length === 0) return null;
      try {
        return await criarPedido(comandaId, itens, observacao);
      } catch (e) {
        avisar(e);
        return null;
      }
    },
    [dados.produtos, avisar]
  );

  const avancarItem = useCallback(
    (pedidoId: string, itemId: string) => {
      avancarStatusDoItem(pedidoId, itemId, (i) => PROXIMO_STATUS[i.status] ?? i.status).catch(
        avisar
      );
    },
    [avisar]
  );

  /* -------------------------------- cadastros ---------------------------- */

  const salvarProduto = useCallback((p: Produto) => void gravarProduto(p).catch(avisar), [avisar]);
  const excluirProduto = useCallback((id: string) => void apagarProduto(id).catch(avisar), [avisar]);
  const salvarMesa = useCallback((m: Mesa) => void gravarMesa(m).catch(avisar), [avisar]);
  const excluirMesa = useCallback((id: string) => void apagarMesa(id).catch(avisar), [avisar]);
  const salvarUsuario = useCallback((u: Usuario) => void gravarUsuario(u).catch(avisar), [avisar]);
  const excluirUsuario = useCallback((id: string) => void apagarUsuario(id).catch(avisar), [avisar]);

  const cadastrarUsuario = useCallback(async (novo: NovoUsuario): Promise<Resultado> => {
    const conta = await criarContaDeFuncionario({
      email: novo.email,
      senha: novo.senha,
      nome: novo.nome
    });
    if (!conta.ok) return conta;
    try {
      await gravarUsuario({
        id: conta.uid,
        nome: novo.nome.trim(),
        email: novo.email.trim().toLowerCase(),
        perfil: novo.perfil,
        ativo: true,
        criadoEm: hojeLocal(),
        cor: novo.cor
      });
      return { ok: true };
    } catch (e) {
      return { ok: false, erro: mensagemDeErro(e) };
    }
  }, []);

  const valor: AppContextValor = {
    dados,
    sessao,
    carregando,
    iniciando,
    avisoAcesso,
    limparAviso,
    configurarSistema,
    sair,
    mesa,
    comanda,
    produto,
    usuario,
    comandasDaMesa,
    pedidosDaComanda,
    itensDaComanda,
    totalComanda,
    totalMesa,
    mesaOcupada,
    filaDoSetor,
    resumoDoTurno,
    abrirComanda,
    encerrarComanda,
    encerrarMesa,
    registrarPedido,
    avancarItem,
    salvarProduto,
    excluirProduto,
    salvarMesa,
    excluirMesa,
    cadastrarUsuario,
    salvarUsuario,
    excluirUsuario
  };

  return <AppContext.Provider value={valor}>{children}</AppContext.Provider>;
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp precisa estar dentro de <AppProvider>');
  return ctx;
};
