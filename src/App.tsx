import React from 'react';
import { Navigate, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';

import { AppProvider, inicioDoPerfil, pode, useApp } from './context/AppContext';
import AppMenu from './components/AppMenu';

import Login from './pages/Login';
import Mesas from './pages/Mesas';
import MesaDetalhe from './pages/MesaDetalhe';
import MesasCadastro from './pages/MesasCadastro';
import ComandaDetalhe from './pages/ComandaDetalhe';
import NovoPedido from './pages/NovoPedido';
import EscolherComanda from './pages/EscolherComanda';
import Fila from './pages/Fila';
import Historico from './pages/Historico';
import Produtos from './pages/Produtos';
import ProdutoEditar from './pages/ProdutoEditar';
import Usuarios from './pages/Usuarios';
import UsuarioEditar from './pages/UsuarioEditar';
import Relatorios from './pages/Relatorios';

/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Tema escuro do Ionic (ativado pela classe .ion-palette-dark no <html>) */
import '@ionic/react/css/palettes/dark.class.css';

/* Theme variables */
import './theme/variables.css';
import './theme/app.css';

setupIonicReact();

/**
 * Bloqueia as telas internas: exige login e, quando a tela tem dono,
 * um perfil com acesso (tabela ACESSO do AppContext).
 */
const Protegido: React.FC<{ rota: string; children: React.ReactNode }> = ({ rota, children }) => {
  const { sessao, carregando } = useApp();
  if (carregando) return null;
  if (!sessao) return <Navigate to="/login" replace />;
  if (!pode(sessao.perfil, rota)) return <Navigate to={inicioDoPerfil(sessao.perfil)} replace />;
  return <>{children}</>;
};

/** Quem já está logado não vê a tela de login: vai direto para a tela do seu perfil. */
const SomenteDeslogado: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { sessao, iniciando } = useApp();
  if (iniciando) return null;
  if (sessao) return <Navigate to={inicioDoPerfil(sessao.perfil)} replace />;
  return <>{children}</>;
};

/** Tela inicial: depende do perfil de quem entrou. */
const Inicio: React.FC = () => {
  const { sessao, carregando } = useApp();
  if (carregando) return null;
  return <Navigate to={sessao ? inicioDoPerfil(sessao.perfil) : '/login'} replace />;
};

const p = (rota: string, tela: React.ReactNode) => <Protegido rota={rota}>{tela}</Protegido>;

const App: React.FC = () => (
  <IonApp>
    <AppProvider>
      <IonReactRouter>
        <AppMenu />
        <IonRouterOutlet id="conteudo-principal">
          <Route path="/login" element={<SomenteDeslogado><Login /></SomenteDeslogado>} />

          <Route path="/mesas" element={p('/mesas', <Mesas />)} />
          <Route path="/mesas/:mesaId" element={p('/mesas', <MesaDetalhe />)} />
          <Route path="/mesas-cadastro" element={p('/mesas-cadastro', <MesasCadastro />)} />

          <Route path="/comandas/:comandaId" element={p('/comandas', <ComandaDetalhe />)} />
          <Route path="/comandas/:comandaId/novo-pedido" element={p('/comandas', <NovoPedido />)} />
          <Route path="/novo-pedido" element={p('/novo-pedido', <EscolherComanda />)} />

          <Route path="/cozinha" element={p('/cozinha', <Fila setor="cozinha" />)} />
          <Route path="/salao" element={p('/salao', <Fila setor="salao" />)} />

          <Route path="/historico" element={p('/historico', <Historico />)} />

          <Route path="/produtos" element={p('/produtos', <Produtos />)} />
          <Route path="/produtos/:produtoId" element={p('/produtos', <ProdutoEditar />)} />

          <Route path="/usuarios" element={p('/usuarios', <Usuarios />)} />
          <Route path="/usuarios/:usuarioId" element={p('/usuarios', <UsuarioEditar />)} />

          <Route path="/relatorios" element={p('/relatorios', <Relatorios />)} />

          <Route path="/" element={<Inicio />} />
        </IonRouterOutlet>
      </IonReactRouter>
    </AppProvider>
  </IonApp>
);

export default App;
