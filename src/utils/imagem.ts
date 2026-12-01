/**
 * Desenha uma imagem (foto, frame de vídeo...) num canvas reduzido e devolve um JPEG em data URL.
 * O lado maior fica com no máximo `ladoMaximo` px.
 */
export const reduzirParaJpeg = (
  fonte: CanvasImageSource,
  largura: number,
  altura: number,
  ladoMaximo: number
) => {
  const escala = Math.min(1, ladoMaximo / Math.max(largura, altura));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(largura * escala);
  canvas.height = Math.round(altura * escala);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(fonte, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.78);
};
