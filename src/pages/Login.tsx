import React, { useEffect, useState } from 'react';
import { IonContent, IonIcon, IonPage, useIonAlert, useIonLoading } from '@ionic/react';
import {
  eyeOffOutline,
  eyeOutline,
  lockClosedOutline,
  mailOutline,
  personOutline
} from 'ionicons/icons';
import { useApp } from '../context/AppContext';
import { entrar, enviarRedefinicaoDeSenha } from '../services/auth';
import { sistemaConfigurado } from '../services/db';
import { firebaseConfigurado, usandoEmulador } from '../services/firebase';
import { BotaoTema } from '../components/SeletorTema';

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Login pelo Firebase Authentication (e-mail e senha).
 * Não existe cadastro aberto: as contas são criadas pelo administrador em "Usuários".
 * A única exceção é o primeiro acesso, quando o banco ainda está vazio e a tela
 * vira "Configurar o sistema" para criar a conta do administrador.
 */
const Login: React.FC = () => {
  const { configurarSistema, avisoAcesso, limparAviso } = useApp();
  const [mostrarAlerta] = useIonAlert();
  const [mostrarCarregando, esconderCarregando] = useIonLoading();

  const [modo, setModo] = useState<'entrar' | 'configurar'>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [tocado, setTocado] = useState({ nome: false, email: false, senha: false });

  // Banco ainda sem administrador? Então esta é a tela de primeiro acesso.
  useEffect(() => {
    if (!firebaseConfigurado) return;
    let ativo = true;
    sistemaConfigurado().then((ok) => {
      if (ativo && ok === false) setModo('configurar');
    });
    return () => {
      ativo = false;
    };
  }, []);

  const configurando = modo === 'configurar';
  const erroNome = configurando && nome.trim().length < 2 ? 'Informe seu nome' : '';
  const erroEmail = !EMAIL_VALIDO.test(email.trim()) ? 'E-mail inválido' : '';
  const erroSenha = senha.length < 6 ? 'A senha deve ter no mínimo 6 caracteres' : '';
  const valido = !erroNome && !erroEmail && !erroSenha;

  const submeter = async (e: React.FormEvent) => {
    e.preventDefault();
    setTocado({ nome: true, email: true, senha: true });
    if (!valido) return;
    limparAviso();

    await mostrarCarregando({
      message: configurando ? 'Configurando o sistema...' : 'Entrando...'
    });
    const r = configurando
      ? await configurarSistema({ nome, email, senha })
      : await entrar({ email, senha });
    await esconderCarregando();

    // Deu certo: o AppContext carrega o cadastro e a rota leva para a tela do perfil.
    if (r.ok) return;
    mostrarAlerta({
      header: configurando ? 'Falha na configuração' : 'Falha na entrada',
      message: r.erro,
      buttons: ['OK']
    });
    if (configurando) {
      const ok = await sistemaConfigurado();
      if (ok) setModo('entrar');
    }
  };

  const esqueciSenha = async () => {
    if (erroEmail) {
      setTocado((t) => ({ ...t, email: true }));
      return;
    }
    const r = await enviarRedefinicaoDeSenha(email);
    mostrarAlerta({
      header: r.ok ? 'E-mail enviado' : 'Não foi possível enviar',
      message: r.ok
        ? `Se ${email.trim()} tiver uma conta, chegará um link para criar uma nova senha.`
        : r.erro,
      buttons: ['OK']
    });
  };

  return (
    <IonPage>
      <IonContent fullscreen>
        <form className="dl-login" onSubmit={submeter} noValidate>
          <div className="dl-login__topo">
            <BotaoTema />
            <img
              className="dl-login__logo"
              src="/icons/icon.svg"
              alt="Dudu Lanches"
              width="128"
              height="128"
            />
            <h1 className="dl-login__marca">Dudu Lanches</h1>
            <p className="dl-login__slogan">O POINT DO AÇAÍ</p>
          </div>

          <div className="dl-login__card">
            <h2 className="dl-login__titulo">
              {configurando ? 'Configurar o sistema' : 'Bem-vindo de volta'}
            </h2>
            <p className="dl-login__sub">
              {configurando
                ? 'Primeiro acesso: crie a conta do administrador. O cardápio e as mesas serão criados automaticamente.'
                : 'Entre com o login que o administrador criou para você'}
            </p>

            {usandoEmulador && (
              <p className="dl-field__erro" style={{ textAlign: 'center', marginBottom: 14 }}>
                Modo de teste: usando os emuladores locais do Firebase.
              </p>
            )}

            {avisoAcesso && (
              <p className="dl-field__erro" style={{ textAlign: 'center', marginBottom: 14 }}>
                {avisoAcesso}
              </p>
            )}

            {!firebaseConfigurado && (
              <p className="dl-field__erro" style={{ textAlign: 'center', marginBottom: 14 }}>
                Firebase ainda não configurado.
              </p>
            )}

            {configurando && (
              <div className="dl-field">
                <label className="dl-field__label" htmlFor="nome">
                  Nome
                </label>
                <div className="dl-input">
                  <IonIcon icon={personOutline} aria-hidden="true" />
                  <input
                    id="nome"
                    value={nome}
                    autoComplete="name"
                    placeholder="Seu nome completo"
                    onChange={(e) => setNome(e.target.value)}
                    onBlur={() => setTocado((t) => ({ ...t, nome: true }))}
                  />
                </div>
                {tocado.nome && erroNome && <p className="dl-field__erro">{erroNome}</p>}
              </div>
            )}

            <div className="dl-field">
              <label className="dl-field__label" htmlFor="email">
                E-mail
              </label>
              <div className="dl-input">
                <IonIcon icon={mailOutline} aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  inputMode="email"
                  value={email}
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="voce@email.com"
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTocado((t) => ({ ...t, email: true }))}
                />
              </div>
              {tocado.email && erroEmail && <p className="dl-field__erro">{erroEmail}</p>}
            </div>

            <div className="dl-field">
              <label className="dl-field__label" htmlFor="senha">
                Senha
              </label>
              <div className="dl-input">
                <IonIcon icon={lockClosedOutline} aria-hidden="true" />
                <input
                  id="senha"
                  type={verSenha ? 'text' : 'password'}
                  value={senha}
                  autoComplete={configurando ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  onChange={(e) => setSenha(e.target.value)}
                  onBlur={() => setTocado((t) => ({ ...t, senha: true }))}
                />
                <button
                  type="button"
                  className="dl-input__olho"
                  aria-label={verSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setVerSenha((v) => !v)}
                >
                  <IonIcon icon={verSenha ? eyeOffOutline : eyeOutline} />
                </button>
              </div>
              {tocado.senha && erroSenha && <p className="dl-field__erro">{erroSenha}</p>}
            </div>

            <button
              className="dl-btn dl-btn--primario dl-btn--bloco"
              type="submit"
              style={{ marginTop: 18 }}
            >
              {configurando ? 'Criar administrador' : 'Entrar'}
            </button>

            {!configurando && (
              <button
                className="dl-btn dl-btn--contorno dl-btn--bloco"
                type="button"
                style={{ marginTop: 10 }}
                onClick={esqueciSenha}
              >
                Esqueci minha senha
              </button>
            )}
          </div>
        </form>
      </IonContent>
    </IonPage>
  );
};

export default Login;
