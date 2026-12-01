import React from 'react';
import { IonContent, IonIcon, IonPage, useIonAlert, useIonToast } from '@ionic/react';
import { addOutline, appsOutline, chevronForwardOutline } from 'ionicons/icons';
import BrandHeader from '../components/BrandHeader';
import { useApp } from '../context/AppContext';
import { novoId } from '../services/db';
import type { Mesa } from '../types';
import { nomeMesa } from '../utils/format';

/** Cadastro de mesas (administrador): criar, editar e excluir. */
const MesasCadastro: React.FC = () => {
  const { dados, salvarMesa, excluirMesa, mesaOcupada } = useApp();
  const [abrirAlerta] = useIonAlert();
  const [mostrarToast] = useIonToast();

  const avisar = (message: string, color: 'success' | 'danger' = 'danger') =>
    mostrarToast({ message, duration: 2000, position: 'top', color });

  const proximoNumero = Math.max(0, ...dados.mesas.map((m) => m.numero)) + 1;

  const confirmarExclusao = (m: Mesa) => {
    if (mesaOcupada(m.id)) {
      avisar(`${nomeMesa(m.numero)} tem comanda aberta. Encerre antes de excluir.`);
      return;
    }
    abrirAlerta({
      header: `Excluir ${nomeMesa(m.numero)}`,
      message: 'A mesa sai do salão. O histórico das comandas dela continua salvo.',
      buttons: [
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Excluir',
          role: 'destructive',
          handler: () => {
            excluirMesa(m.id);
            avisar(`${nomeMesa(m.numero)} excluída.`, 'success');
          }
        }
      ]
    });
  };

  const abrirFormulario = (existente?: Mesa) =>
    abrirAlerta({
      header: existente ? `Editar ${nomeMesa(existente.numero)}` : 'Nova mesa',
      inputs: [
        {
          name: 'numero',
          type: 'number',
          label: 'Número',
          placeholder: 'Número da mesa',
          value: existente?.numero ?? proximoNumero,
          min: 1
        },
        {
          name: 'local',
          type: 'text',
          placeholder: 'Local (ex.: Salão principal)',
          value: existente?.local ?? 'Salão principal'
        },
        {
          name: 'lugares',
          type: 'number',
          placeholder: 'Lugares',
          value: existente?.lugares ?? 4,
          min: 1
        }
      ],
      buttons: [
        ...(existente
          ? [
              {
                text: 'Excluir',
                role: 'destructive',
                handler: () => {
                  confirmarExclusao(existente);
                }
              }
            ]
          : []),
        { text: 'Cancelar', role: 'cancel' },
        {
          text: 'Salvar',
          handler: (v: { numero: string; local: string; lugares: string }) => {
            const numero = Number(v.numero);
            const lugares = Number(v.lugares);
            if (!Number.isInteger(numero) || numero < 1) {
              avisar('Informe um número de mesa válido.');
              return false;
            }
            if (!Number.isInteger(lugares) || lugares < 1) {
              avisar('Informe a quantidade de lugares.');
              return false;
            }
            if (dados.mesas.some((m) => m.numero === numero && m.id !== existente?.id)) {
              avisar(`Já existe a ${nomeMesa(numero)}.`);
              return false;
            }
            salvarMesa({
              id: existente?.id ?? novoId('mesas'),
              numero,
              local: v.local.trim() || 'Salão principal',
              lugares
            });
            avisar(existente ? 'Mesa atualizada.' : `${nomeMesa(numero)} cadastrada.`, 'success');
            return true;
          }
        }
      ]
    });

  return (
    <IonPage>
      <BrandHeader
        titulo="Cadastro de Mesas"
        subtitulo={`${dados.mesas.length} ${dados.mesas.length === 1 ? 'mesa' : 'mesas'}`}
        acao={
          <button className="dl-icon-btn" type="button" aria-label="Mesas">
            <IonIcon icon={appsOutline} />
          </button>
        }
      />

      <IonContent>
        <div className="dl-page dl-stack">
          {dados.mesas.length === 0 && (
            <p className="dl-empty">Nenhuma mesa cadastrada. Toque em + para criar a primeira.</p>
          )}

          {dados.mesas.map((m) => {
            const ocupada = mesaOcupada(m.id);
            return (
              <button key={m.id} type="button" className="dl-row" onClick={() => abrirFormulario(m)}>
                <span className="dl-row__icone">{String(m.numero).padStart(2, '0')}</span>
                <div className="dl-row__main">
                  <p className="dl-row__title">{nomeMesa(m.numero)}</p>
                  <p className="dl-row__sub">
                    {m.local} · {m.lugares} lugares
                  </p>
                </div>
                <div className="dl-row__right">
                  {ocupada ? 'Ocupada' : 'Livre'}
                  <IonIcon icon={chevronForwardOutline} />
                </div>
              </button>
            );
          })}
        </div>

        <button
          className="dl-fab"
          type="button"
          aria-label="Nova mesa"
          onClick={() => abrirFormulario()}
        >
          <IonIcon icon={addOutline} />
        </button>
      </IonContent>
    </IonPage>
  );
};

export default MesasCadastro;
