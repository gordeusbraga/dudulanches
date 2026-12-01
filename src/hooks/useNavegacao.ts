import { useMemo } from 'react';
import { useIonRouter } from '@ionic/react';

/** Telas do menu lateral: são "raízes", nunca ficam empilhadas umas sobre as outras. */
const RAIZES = new Set([
  '/mesas',
  '/novo-pedido',
  '/historico',
  '/cozinha',
  '/salao',
  '/produtos',
  '/mesas-cadastro',
  '/usuarios',
  '/relatorios'
]);

/**
 * Navegação pela pilha do Ionic.
 *
 * O roteador do Ionic mantém as telas abertas numa pilha. Ir "para frente" para uma
 * tela que já está atrás na pilha faz ela piscar (aparece, some e entra de novo com
 * animação). Por isso:
 *  - se o destino é a tela logo atrás, volta (animação de voltar);
 *  - se é uma tela do menu, troca a raiz (sem animação, limpa a pilha);
 *  - senão, abre por cima (animação de avançar).
 */
export const useNavegacao = () => {
  const ionRouter = useIonRouter();

  return useMemo(() => {
    const irPara = (rota: string) => {
      if (ionRouter.canGoBack() && ionRouter.routeInfo.pushedByRoute === rota) {
        ionRouter.goBack();
      } else if (RAIZES.has(rota)) {
        ionRouter.navigateRoot(rota);
      } else {
        ionRouter.push(rota, 'forward', 'push');
      }
    };

    /** Botão de voltar: volta na pilha; se a tela foi aberta direto (link), vai para `padrao`. */
    const voltar = (padrao: string) => {
      if (ionRouter.canGoBack()) ionRouter.goBack();
      else irPara(padrao);
    };

    return { irPara, voltar, raiz: (rota: string) => ionRouter.navigateRoot(rota) };
  }, [ionRouter]);
};
