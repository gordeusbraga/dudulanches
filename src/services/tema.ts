/**
 * Tema claro / escuro.
 *
 * Usa a paleta escura de classe do Ionic (`.ion-palette-dark` no <html>)
 * e as variáveis --dl-* redefinidas em theme/variables.css.
 * "sistema" segue a preferência do aparelho (prefers-color-scheme).
 */

export type Tema = 'sistema' | 'claro' | 'escuro';

const CHAVE = 'dudulanches:tema';
const consulta = () => window.matchMedia('(prefers-color-scheme: dark)');

export const temaSalvo = (): Tema => {
  try {
    const t = localStorage.getItem(CHAVE);
    if (t === 'claro' || t === 'escuro' || t === 'sistema') return t;
  } catch {
    // storage indisponível
  }
  return 'sistema';
};

export const temaEhEscuro = (tema: Tema = temaSalvo()) =>
  tema === 'escuro' || (tema === 'sistema' && consulta().matches);

export const aplicarTema = (tema: Tema) => {
  const escuro = temaEhEscuro(tema);
  document.documentElement.classList.toggle('ion-palette-dark', escuro);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', escuro ? '#1A0E2E' : '#6114BE');
};

export const salvarTema = (tema: Tema) => {
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    // ignora
  }
  aplicarTema(tema);
};

/** Aplica o tema salvo e acompanha mudanças do sistema quando estiver em "sistema". */
export const iniciarTema = () => {
  aplicarTema(temaSalvo());
  consulta().addEventListener('change', () => {
    if (temaSalvo() === 'sistema') aplicarTema('sistema');
  });
};
