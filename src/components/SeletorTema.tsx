import React, { useState } from 'react';
import { IonIcon } from '@ionic/react';
import { contrastOutline, moonOutline, sunnyOutline } from 'ionicons/icons';
import { salvarTema, temaEhEscuro, temaSalvo, type Tema } from '../services/tema';

const OPCOES: { valor: Tema; rotulo: string; icone: string }[] = [
  { valor: 'claro', rotulo: 'Claro', icone: sunnyOutline },
  { valor: 'escuro', rotulo: 'Escuro', icone: moonOutline },
  { valor: 'sistema', rotulo: 'Sistema', icone: contrastOutline }
];

/** Seletor de tema (claro / escuro / sistema) usado no menu lateral. */
export const SeletorTema: React.FC = () => {
  const [tema, setTema] = useState<Tema>(() => temaSalvo());

  const escolher = (t: Tema) => {
    setTema(t);
    salvarTema(t);
  };

  return (
    <div className="dl-tema">
      <p className="dl-tema__label">APARÊNCIA</p>
      <div className="dl-tema__opcoes" role="radiogroup" aria-label="Tema do aplicativo">
        {OPCOES.map((o) => (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={tema === o.valor}
            className={`dl-tema__opcao ${tema === o.valor ? 'dl-tema__opcao--ativa' : ''}`}
            onClick={() => escolher(o.valor)}
          >
            <IonIcon icon={o.icone} aria-hidden="true" />
            {o.rotulo}
          </button>
        ))}
      </div>
    </div>
  );
};

/** Botão redondo que alterna entre claro e escuro (tela de login). */
export const BotaoTema: React.FC = () => {
  const [escuro, setEscuro] = useState(() => temaEhEscuro());

  const alternar = () => {
    const novo: Tema = escuro ? 'claro' : 'escuro';
    salvarTema(novo);
    setEscuro(!escuro);
  };

  return (
    <button
      type="button"
      className="dl-icon-btn dl-login__tema"
      aria-label={escuro ? 'Usar tema claro' : 'Usar tema escuro'}
      onClick={alternar}
    >
      <IonIcon icon={escuro ? sunnyOutline : moonOutline} />
    </button>
  );
};
