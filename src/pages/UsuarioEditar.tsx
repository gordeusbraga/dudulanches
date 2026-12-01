import React, { useState } from 'react';
import {
  IonContent,
  IonFooter,
  IonIcon,
  IonPage,
  IonToggle,
  useIonAlert,
  useIonLoading,
  useIonToast
} from '@ionic/react';
import {
  cameraOutline,
  checkmarkCircleOutline,
  checkmarkOutline,
  chevronDownOutline,
  closeOutline,
  keyOutline,
  lockClosedOutline,
  mailOutline,
  trashOutline
} from 'ionicons/icons';
import { useParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { PERFIS, PERMISSOES, useApp } from '../context/AppContext';
import type { PerfilUsuario, Usuario } from '../types';
import { enviarRedefinicaoDeSenha } from '../services/auth';
import { dataCadastro, hojeLocal, iniciais } from '../utils/format';
import { useNavegacao } from '../hooks/useNavegacao';

const CORES = ['#6114BE', '#E8A317', '#1FA97A', '#D4574E', '#8B5CF6', '#2E7FD4'];

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const UsuarioEditar: React.FC = () => {
  const { usuarioId = '' } = useParams();
  const { irPara } = useNavegacao();
  const { usuario, cadastrarUsuario, salvarUsuario, excluirUsuario, sessao } = useApp();
  const [confirmar] = useIonAlert();
  const [mostrarToast] = useIonToast();
  const [mostrarCarregando, esconderCarregando] = useIonLoading();

  const existente = usuario(usuarioId);
  const novo = usuarioId === 'novo';

  const [form, setForm] = useState<Usuario>(
    existente ?? {
      id: '',
      nome: '',
      email: '',
      perfil: 'garcom',
      ativo: true,
      criadoEm: hojeLocal(),
      cor: CORES[Math.floor(Math.random() * CORES.length)]
    }
  );
  const [senha, setSenha] = useState('');

  if (!existente && !novo) {
    return (
      <IonPage>
        <PageHeader titulo="Usuário não encontrado" />
        <IonContent>
          <p className="dl-empty">Esse usuário não existe mais.</p>
        </IonContent>
      </IonPage>
    );
  }

  const mudar = <K extends keyof Usuario>(campo: K, valor: Usuario[K]) =>
    setForm((f) => ({ ...f, [campo]: valor }));

  const erro = (message: string) =>
    mostrarToast({ message, duration: 2200, position: 'top', color: 'danger' });

  const salvar = async () => {
    if (!form.nome.trim()) return erro('Preencha o nome.');

    if (novo) {
      if (!EMAIL_VALIDO.test(form.email.trim())) return erro('Informe um e-mail válido.');
      if (senha.length < 6) return erro('A senha inicial precisa ter pelo menos 6 caracteres.');
      await mostrarCarregando({ message: 'Criando o acesso...' });
      const r = await cadastrarUsuario({
        nome: form.nome,
        email: form.email,
        senha,
        perfil: form.perfil,
        cor: form.cor
      });
      await esconderCarregando();
      if (!r.ok) return erro(r.erro);
      mostrarToast({
        message: `Acesso criado. ${form.nome.trim().split(' ')[0]} já pode entrar com o e-mail e a senha.`,
        duration: 2600,
        position: 'top',
        color: 'success'
      });
    } else {
      salvarUsuario({ ...form, nome: form.nome.trim() });
      mostrarToast({
        message: 'Usuário atualizado.',
        duration: 1800,
        position: 'top',
        color: 'success'
      });
    }
    irPara('/usuarios');
  };

  const redefinirSenha = async () => {
    const r = await enviarRedefinicaoDeSenha(form.email);
    mostrarToast({
      message: r.ok ? `Link para nova senha enviado para ${form.email}.` : r.erro,
      duration: 2600,
      position: 'top',
      color: r.ok ? 'success' : 'danger'
    });
  };

  const excluir = () =>
    confirmar({
      header: 'Excluir usuário',
      message: `${form.nome || 'Este usuário'} perde o acesso ao sistema. As comandas que atendeu continuam no histórico.`,
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            excluirUsuario(form.id);
            irPara('/usuarios');
          }
        }
      ]
    });

  const ehEuMesmo = sessao?.id === form.id;

  return (
    <IonPage>
      <PageHeader
        titulo={novo ? 'Novo Usuário' : 'Editar Usuário'}
        subtitulo={novo ? 'Cadastro de acesso' : form.nome}
        acoes={
          !novo && !ehEuMesmo ? (
            <button
              className="dl-icon-btn dl-icon-btn--danger"
              type="button"
              aria-label="Excluir usuário"
              onClick={excluir}
            >
              <IonIcon icon={trashOutline} />
            </button>
          ) : undefined
        }
      />

      <IonContent>
        <div className="dl-page">
          <div className="dl-avatar-edit">
            <div className="dl-avatar dl-avatar--lg" style={{ background: form.cor }}>
              {iniciais(form.nome || '?')}
            </div>
            <button
              className="dl-avatar-edit__cam"
              type="button"
              aria-label="Trocar a cor do avatar"
              onClick={() =>
                mudar('cor', CORES[(CORES.indexOf(form.cor) + 1) % CORES.length])
              }
            >
              <IonIcon icon={cameraOutline} />
            </button>
          </div>

          <div className="dl-centro">
            <p className="dl-centro__nome">{form.nome || 'Novo usuário'}</p>
            <p className="dl-centro__sub">
              {novo
                ? 'O funcionário entra com este e-mail e senha'
                : `Cadastrado em ${dataCadastro(form.criadoEm)}`}
            </p>
          </div>

          <div className="dl-field">
            <label className="dl-field__label" htmlFor="nome">
              Nome completo
            </label>
            <div className="dl-input">
              <input
                id="nome"
                value={form.nome}
                placeholder="Ex.: Carlos Silva"
                onChange={(e) => mudar('nome', e.target.value)}
              />
            </div>
          </div>

          <div className="dl-field">
            <label className="dl-field__label" htmlFor="email">
              E-mail de acesso
            </label>
            <div className="dl-input">
              <IonIcon icon={mailOutline} />
              <input
                id="email"
                type="email"
                inputMode="email"
                value={form.email}
                disabled={!novo}
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="carlos@dudulanches.com"
                onChange={(e) => mudar('email', e.target.value)}
              />
            </div>
          </div>

          {novo ? (
            <div className="dl-field">
              <label className="dl-field__label" htmlFor="senha">
                Senha inicial
              </label>
              <div className="dl-input">
                <IonIcon icon={lockClosedOutline} />
                <input
                  id="senha"
                  type="text"
                  value={senha}
                  autoComplete="new-password"
                  autoCapitalize="none"
                  placeholder="Mínimo de 6 caracteres"
                  onChange={(e) => setSenha(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <button
              className="dl-btn dl-btn--contorno dl-btn--bloco"
              type="button"
              style={{ marginBottom: 14 }}
              onClick={redefinirSenha}
            >
              <IonIcon icon={keyOutline} />
              Enviar link para nova senha
            </button>
          )}

          <div className="dl-field">
            <label className="dl-field__label" htmlFor="perfil">
              Perfil de acesso
            </label>
            <div className="dl-input dl-input--select">
              <select
                id="perfil"
                value={form.perfil}
                disabled={ehEuMesmo}
                onChange={(e) => mudar('perfil', e.target.value as PerfilUsuario)}
              >
                {Object.entries(PERFIS).map(([id, rotulo]) => (
                  <option key={id} value={id}>
                    {rotulo}
                  </option>
                ))}
              </select>
              <IonIcon icon={chevronDownOutline} className="dl-input__caret" />
            </div>
          </div>

          <div className="dl-permissoes">
            <p className="dl-permissoes__titulo">PERMISSÕES DESTE PERFIL</p>
            {PERMISSOES[form.perfil].map((p) => (
              <div
                key={p.texto}
                className={`dl-permissoes__item ${
                  p.permitido ? 'dl-permissoes__item--ok' : 'dl-permissoes__item--nao'
                }`}
              >
                <IonIcon icon={p.permitido ? checkmarkCircleOutline : closeOutline} />
                {p.texto}
              </div>
            ))}
          </div>

          <div className="dl-switch-row" style={{ marginTop: 14 }}>
            <div>
              <p className="dl-switch-row__title">Usuário ativo</p>
              <p className="dl-switch-row__sub">Pode entrar no sistema</p>
            </div>
            <IonToggle
              checked={form.ativo}
              disabled={ehEuMesmo}
              onIonChange={(e) => mudar('ativo', e.detail.checked)}
            />
          </div>
        </div>
      </IonContent>

      <IonFooter className="ion-no-border">
        <div className="dl-footer">
          <button className="dl-btn dl-btn--primario dl-btn--bloco" type="button" onClick={salvar}>
            <IonIcon icon={checkmarkOutline} />
            {novo ? 'Criar acesso' : 'Salvar Usuário'}
          </button>
          {!novo && !ehEuMesmo && (
            <button
              className="dl-btn dl-btn--perigo dl-btn--bloco"
              type="button"
              style={{ marginTop: 10 }}
              onClick={excluir}
            >
              <IonIcon icon={trashOutline} />
              Excluir Usuário
            </button>
          )}
        </div>
      </IonFooter>
    </IonPage>
  );
};

export default UsuarioEditar;
