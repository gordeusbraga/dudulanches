import React from 'react';
import { IonHeader, IonIcon } from '@ionic/react';
import { chevronBackOutline } from 'ionicons/icons';
import { useLocation } from 'react-router-dom';
import { useNavegacao } from '../hooks/useNavegacao';

interface Props {
  titulo: string;
  subtitulo?: string;
  aoVoltar?: () => void;
  /** Para onde ir quando não há tela anterior (tela aberta direto por link). */
  voltarPara?: string;
  acoes?: React.ReactNode;
}

/** Cabeçalho claro das telas de detalhe e formulários. */
const PageHeader: React.FC<Props> = ({ titulo, subtitulo, aoVoltar, voltarPara, acoes }) => {
  const { voltar } = useNavegacao();
  const { pathname } = useLocation();
  // Sem tela anterior: sobe um nível (/mesas/123 → /mesas), ou vai para o início.
  const pai = pathname.split('/').slice(0, -1).join('/');
  const padrao = voltarPara ?? (['/mesas', '/produtos', '/usuarios'].includes(pai) ? pai : '/');

  return (
    <IonHeader className="ion-no-border">
      <div className="dl-page-header">
        <button
          className="dl-icon-btn dl-icon-btn--light"
          type="button"
          aria-label="Voltar"
          onClick={() => (aoVoltar ? aoVoltar() : voltar(padrao))}
        >
          <IonIcon icon={chevronBackOutline} />
        </button>

        <div className="dl-page-header__titles">
          <h1 className="dl-page-header__title">{titulo}</h1>
          {subtitulo && <p className="dl-page-header__subtitle">{subtitulo}</p>}
        </div>

        {acoes && <div className="dl-page-header__actions">{acoes}</div>}
      </div>
    </IonHeader>
  );
};

export default PageHeader;
