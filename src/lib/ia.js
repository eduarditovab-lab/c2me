import { supabase } from "./supabase";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_KEY;

export async function pedirIa(accion, body) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token || "";
  const headers = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
    apikey: key,
  };
  const payload = JSON.stringify({ accion, ...body });

  if (url) {
    try {
      const remoto = await fetch(`${url}/functions/v1/ia`, {
        method: "POST",
        headers,
        body: payload,
      });
      if (remoto.status !== 404) return remoto;
    } catch {
      // Si la función todavía no está publicada, en esta computadora sigue el servidor local.
    }
  }

  if (!import.meta.env.DEV) {
    return new Response(JSON.stringify({ error: "La IA no está publicada." }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }

  const local = accion === "chat" ? "ia" : accion;
  return fetch(`/api/${local}`, { method: "POST", headers, body: payload });
}
