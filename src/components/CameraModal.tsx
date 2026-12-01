import React, { useEffect, useRef, useState } from 'react';
import { IonIcon, IonModal } from '@ionic/react';
import {
  cameraReverseOutline,
  checkmarkOutline,
  closeOutline,
  imagesOutline,
  refreshOutline,
  videocamOffOutline
} from 'ionicons/icons';
import { reduzirParaJpeg } from '../utils/imagem';

/**
 * Câmera do aparelho (recurso nativo) via MediaDevices.getUserMedia.
 * Mostra a prévia ao vivo, tira a foto e devolve um JPEG reduzido.
 * Só funciona em HTTPS ou localhost.
 */

type Lado = 'environment' | 'user';

type Props = {
  aberto: boolean;
  titulo?: string;
  /** Lado maior da foto gerada, em px. */
  ladoMaximo: number;
  onFechar: () => void;
  onFoto: (dataUrl: string) => void;
  /** Alternativa quando a câmera não está disponível. */
  onGaleria?: () => void;
};

const mensagemDeErro = (erro: unknown) => {
  const nome = erro instanceof DOMException ? erro.name : '';
  switch (nome) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'O acesso à câmera foi negado. Libere a câmera para este site nas configurações do navegador.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'Nenhuma câmera foi encontrada neste aparelho.';
    case 'NotReadableError':
    case 'AbortError':
      return 'A câmera está sendo usada por outro aplicativo.';
    default:
      return 'Não foi possível abrir a câmera.';
  }
};

const ConteudoCamera: React.FC<Omit<Props, 'aberto'>> = ({
  titulo = 'Tirar foto',
  ladoMaximo,
  onFechar,
  onFoto,
  onGaleria
}) => {
  const video = useRef<HTMLVideoElement>(null);
  const [lado, setLado] = useState<Lado>('environment');
  const [podeVirar, setPodeVirar] = useState(false);
  const [aoVivo, setAoVivo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [foto, setFoto] = useState<string | null>(null);
  const [flash, setFlash] = useState(false);
  const [tentativa, setTentativa] = useState(0);

  // Liga a câmera escolhida e desliga ao trocar de lado ou fechar.
  useEffect(() => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setErro('Este navegador não permite usar a câmera. Abra o app pelo endereço HTTPS.');
      return;
    }
    const el = video.current;
    let cancelado = false;
    let stream: MediaStream | null = null;
    setAoVivo(false);
    setErro(null);

    navigator.mediaDevices
      .getUserMedia({
        audio: false,
        video: { facingMode: { ideal: lado }, width: { ideal: 1280 }, height: { ideal: 1280 } }
      })
      .then(async (s) => {
        if (cancelado) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        if (el) {
          el.srcObject = s;
          await el.play().catch(() => undefined);
        }
        setAoVivo(true);
        // Os nomes das câmeras só aparecem depois da permissão.
        const aparelhos = await navigator.mediaDevices.enumerateDevices();
        if (!cancelado) setPodeVirar(aparelhos.filter((a) => a.kind === 'videoinput').length > 1);
      })
      .catch((e) => {
        if (!cancelado) setErro(mensagemDeErro(e));
      });

    return () => {
      cancelado = true;
      stream?.getTracks().forEach((t) => t.stop());
      if (el) el.srcObject = null;
    };
  }, [lado, tentativa]);

  const tirarFoto = () => {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    setFoto(reduzirParaJpeg(v, v.videoWidth, v.videoHeight, ladoMaximo));
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    navigator.vibrate?.(30);
  };

  return (
    <div className="dl-camera">
      <div className="dl-camera__topo">
        <button className="dl-camera__icone" type="button" aria-label="Fechar câmera" onClick={onFechar}>
          <IonIcon icon={closeOutline} />
        </button>
        <p className="dl-camera__titulo">{titulo}</p>
        {podeVirar && !foto ? (
          <button
            className="dl-camera__icone"
            type="button"
            aria-label="Trocar câmera"
            onClick={() => setLado((l) => (l === 'environment' ? 'user' : 'environment'))}
          >
            <IonIcon icon={cameraReverseOutline} />
          </button>
        ) : (
          <span className="dl-camera__icone dl-camera__icone--vazio" />
        )}
      </div>

      <div className="dl-camera__visor">
        <video
          ref={video}
          className={`dl-camera__video${lado === 'user' ? ' dl-camera__video--espelho' : ''}`}
          playsInline
          muted
          autoPlay
          hidden={!!foto || !!erro}
        />
        {foto && <img className="dl-camera__foto" src={foto} alt="Foto tirada" />}
        {!aoVivo && !erro && !foto && <p className="dl-camera__aviso">Abrindo a câmera…</p>}
        {erro && (
          <div className="dl-camera__erro">
            <IonIcon icon={videocamOffOutline} />
            <p>{erro}</p>
            <button
              className="dl-btn dl-btn--contorno"
              type="button"
              onClick={() => setTentativa((n) => n + 1)}
            >
              <IonIcon icon={refreshOutline} />
              Tentar de novo
            </button>
          </div>
        )}
        {flash && <div className="dl-camera__flash" />}
      </div>

      <div className="dl-camera__rodape">
        {foto ? (
          <>
            <button className="dl-btn dl-btn--contorno" type="button" onClick={() => setFoto(null)}>
              <IonIcon icon={refreshOutline} />
              Tirar outra
            </button>
            <button className="dl-btn dl-btn--acento" type="button" onClick={() => onFoto(foto)}>
              <IonIcon icon={checkmarkOutline} />
              Usar foto
            </button>
          </>
        ) : (
          <>
            {onGaleria ? (
              <button
                className="dl-camera__icone"
                type="button"
                aria-label="Escolher da galeria"
                onClick={onGaleria}
              >
                <IonIcon icon={imagesOutline} />
              </button>
            ) : (
              <span className="dl-camera__icone dl-camera__icone--vazio" />
            )}
            {erro ? (
              <span className="dl-camera__icone dl-camera__icone--vazio" />
            ) : (
              <button
                className="dl-camera__disparo"
                type="button"
                aria-label="Tirar foto"
                disabled={!aoVivo}
                onClick={tirarFoto}
              />
            )}
            <span className="dl-camera__icone dl-camera__icone--vazio" />
          </>
        )}
      </div>
    </div>
  );
};

const CameraModal: React.FC<Props> = ({ aberto, onFechar, ...resto }) => (
  <IonModal isOpen={aberto} onDidDismiss={onFechar} className="dl-camera-modal">
    {/* Desmonta ao fechar: assim a câmera é desligada na hora. */}
    {aberto && <ConteudoCamera onFechar={onFechar} {...resto} />}
  </IonModal>
);

export default CameraModal;
