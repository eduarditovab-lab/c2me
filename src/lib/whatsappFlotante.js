const CLAVE = "c2m-wa-flotante";

export function botonWhatsappActivo() {
  try {
    return localStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}

export function guardarBotonWhatsapp(encendido) {
  try {
    localStorage.setItem(CLAVE, encendido ? "1" : "0");
  } catch {
    /* el navegador puede bloquear el almacenamiento */
  }
}

export function conBotonWhatsapp(landing) {
  if (!landing || !botonWhatsappActivo()) return landing;
  return {
    ...landing,
    extras: { ...(landing.extras || {}), whatsappFlotante: true },
  };
}
