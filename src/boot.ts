/**
 * Ponto de entrada mínimo (app shell): o navegador pinta a tela splash do index.html
 * imediatamente e só depois baixa o app (Ionic + React), que é o pacote mais pesado.
 * Isso melhora bastante o FCP/LCP no Lighthouse.
 */
const CHAVE_RECARGA = 'dudulanches:recarregou';

const carregarApp = () =>
  import('./main')
    .then(() => {
      try {
        sessionStorage.removeItem(CHAVE_RECARGA);
      } catch {
        // ignora
      }
    })
    .catch(() => {
      // Depois de um deploy novo, uma página antiga (em cache) pode pedir arquivos que
      // não existem mais. Recarrega uma única vez para pegar a versão atual.
      try {
        if (!sessionStorage.getItem(CHAVE_RECARGA)) {
          sessionStorage.setItem(CHAVE_RECARGA, '1');
          window.location.reload();
        }
      } catch {
        window.location.reload();
      }
    });

// Começa depois da primeira pintura (rAF); o setTimeout garante o carregamento
// mesmo quando o navegador pausa o rAF (aba em segundo plano).
let iniciado = false;
const iniciar = () => {
  if (iniciado) return;
  iniciado = true;
  void carregarApp();
};
requestAnimationFrame(() => setTimeout(iniciar, 0));
setTimeout(iniciar, 100);
