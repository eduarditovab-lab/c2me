export function embedDe(url) {
  const texto = enlaceDe(url);
  if (!texto) return "";
  const youtube = texto.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = texto.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return "";
}

export function estaPausada(url) {
  return String(url || "").startsWith("pausada:");
}

export function enlaceDe(url) {
  const texto = String(url || "").trim();
  return texto.startsWith("pausada:") ? texto.slice(8) : texto;
}

export function conPausa(url, pausada) {
  const limpio = enlaceDe(url);
  return pausada && limpio ? `pausada:${limpio}` : limpio;
}
