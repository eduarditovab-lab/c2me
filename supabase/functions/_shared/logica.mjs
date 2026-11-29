const MODEL = "gemini-3.5-flash-lite";

function bytesDe(base64) {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function sesionValida(env, token) {
  if (!token || !env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_KEY) return false;
  const response = await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.VITE_SUPABASE_KEY,
      Authorization: `Bearer ${token}`,
    },
  });
  return response.ok;
}

async function responderChat(body, env, token) {
  if (!env.GEMINI_API_KEY) {
    return { status: 500, payload: { error: "Falta la llave de Gemini." } };
  }
  if (!(await sesionValida(env, token))) {
    return { status: 401, payload: { error: "Tu sesión venció. Entra otra vez." } };
  }

  const messages = Array.isArray(body.messages) ? body.messages.slice(-12) : [];
  const contents = messages
    .filter((item) => item && (item.role === "user" || item.role === "model") && String(item.text || "").trim())
    .map((item) => ({
      role: item.role,
      parts: [{ text: String(item.text).slice(0, 1500) }],
    }));

  while (contents.length && contents[0].role !== "user") contents.shift();
  if (!contents.length) {
    return { status: 400, payload: { error: "Escribe una pregunta." } };
  }

  const context = String(body.context || "").slice(0, 8000);
  const system = [
    "Eres el asistente de c2-me.app, un panel para campañas, contactos y ventas.",
    "Respondes en español, en frases cortas y concretas.",
    "No inventes cifras. Si un dato no viene en el contexto, di que no lo tienes.",
    "Si preguntan la fecha de un contacto, usa la fecha de la lista. Es el día en que dejó sus datos. No digas que te falta si está escrita.",
    "Una cuenta Demo o Pro solo tiene sus contactos. No hables de contactos de otra cuenta.",
    "No menciones que usas Gemini ni hables de llaves o de servidores.",
    "Puedes explicar Sitios, Contactos, Clientes Potenciales, Informes, Marketing y Educación.",
    context ? `Datos actuales del panel:\n${context}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 800 },
      }),
    }
  );

  const payload = await response.json().catch(() => ({}));
  const parts = payload.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text)
    .join("")
    .trim();

  if (!response.ok || !text) {
    return { status: 502, payload: { error: "Gemini no respondió. Intenta otra vez en un momento." } };
  }

  return { status: 200, payload: { text } };
}

function limpiar(value, max) {
  return String(value || "")
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function puntos(value, count) {
  const list = Array.isArray(value) ? value : [];
  return list
    .slice(0, count)
    .map((item) => {
      if (typeof item === "string") return { titulo: limpiar(item, 48), texto: "" };
      return { titulo: limpiar(item?.titulo, 48), texto: limpiar(item?.texto, 160) };
    })
    .filter((item) => item.titulo);
}

function leerJson(text) {
  const trimmed = String(text || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/, "")
    .replace(/```$/, "");
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("json");
  return JSON.parse(trimmed.slice(start, end + 1));
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function usuarioActual(env, token) {
  const response = await fetch(`${env.VITE_SUPABASE_URL}/auth/v1/user`, {
    headers: {
      apikey: env.VITE_SUPABASE_KEY,
      Authorization: `Bearer ${token}`,
    },
  });
  if (!response.ok) return null;
  const user = await response.json().catch(() => null);
  if (!user?.id) return null;
  const perfil = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/perfiles?id=eq.${user.id}&select=rol`, {
    headers: {
      apikey: env.VITE_SUPABASE_KEY,
      Authorization: `Bearer ${token}`,
    },
  });
  const rows = await perfil.json().catch(() => []);
  return { id: user.id, rol: Array.isArray(rows) ? rows[0]?.rol || "" : "" };
}

function fotosElegidas(env, value) {
  const base = `${env.VITE_SUPABASE_URL}/storage/v1/object/public/medios/`;
  const list = Array.isArray(value) ? value : [];
  return list
    .filter((item) => item && typeof item.url === "string" && item.url.startsWith(base))
    .slice(0, 4)
    .map((item) => ({
      url: item.url,
      nombre: limpiar(item.nombre, 80) || "Foto",
      origen: "subida",
    }));
}

function promptFoto(pedido, persona) {
  return [
    "Fotografía realista, horizontal, para la portada de una página de un negocio.",
    "Sin texto, sin letras, sin logos, sin marcas de agua y sin collage.",
    `Negocio: ${limpiar(persona, 80) || "un negocio"}.`,
    `Tema: ${limpiar(pedido, 400)}.`,
  ].join(" ");
}

function notaFoto(error) {
  const text = String(error?.message || error || "");
  if (/429|quota|RESOURCE_EXHAUSTED|limit: 0|billing/i.test(text)) {
    return "La página quedó lista. La clave actual no crea fotos. Al agregar la clave de OpenAI, la IA las hace con gpt-image-1-mini. También puedes subir una.";
  }
  return "La página quedó lista. No pude crear la foto. Súbela en Multimedia, o activa la clave de imágenes.";
}

async function pedirGeminiImagen(env, prompt) {
  const model = env.GEMINI_IMAGE_MODEL || "gemini-2.5-flash-image";
  const pedir = (conFormato) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      signal: AbortSignal.timeout(50000),
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: conFormato
          ? { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "16:9" } }
          : { responseModalities: ["IMAGE"] },
      }),
    });

  let response = await pedir(true);
  if (response.status === 400) response = await pedir(false);
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message || `gemini ${response.status}`);
  }
  const parts = payload.candidates?.[0]?.content?.parts || [];
  const image = parts.find((part) => part.inlineData?.data || part.inline_data?.data);
  const blob = image?.inlineData || image?.inline_data;
  if (!blob?.data) throw new Error("sin imagen");
  return { bytes: bytesDe(blob.data), mime: blob.mimeType || blob.mime_type || "image/png" };
}

async function pedirOpenAiImagen(env, prompt) {
  const model = env.OPENAI_IMAGE_MODEL || "gpt-image-1-mini";
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${env.OPENAI_API_KEY}`,
    },
    signal: AbortSignal.timeout(50000),
    body: JSON.stringify({
      model,
      prompt,
      size: "1536x1024",
      n: 1,
    }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message || `openai ${response.status}`);
  }
  const encoded = payload.data?.[0]?.b64_json;
  if (!encoded) throw new Error("sin imagen");
  return { bytes: bytesDe(encoded), mime: "image/png" };
}

async function crearImagen(env, prompt) {
  if (env.OPENAI_API_KEY) return pedirOpenAiImagen(env, prompt);
  if (!env.GEMINI_API_KEY) throw new Error("sin clave");
  return pedirGeminiImagen(env, prompt);
}

async function campanaDe(env, token, usuario, campaignId) {
  if (!UUID.test(String(campaignId || ""))) return null;
  const response = await fetch(
    `${env.VITE_SUPABASE_URL}/rest/v1/campanas?id=eq.${campaignId}&select=id,user_id`,
    {
      headers: {
        apikey: env.VITE_SUPABASE_KEY,
        Authorization: `Bearer ${token}`,
      },
    }
  );
  const rows = await response.json().catch(() => []);
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) return null;
  if (usuario.rol !== "admin" && row.user_id !== usuario.id) return null;
  return row;
}

async function publicarFoto(env, userId, bytes, mime, nombre, campaignId) {
  const key = env.SUPABASE_SERVICE_ROLE || env.SUPABASE_SECRET_KEY;
  if (!key || !UUID.test(userId)) throw new Error("sin almacenamiento");
  const ext = mime.includes("jpeg") ? "jpg" : mime.includes("webp") ? "webp" : "png";
  const ruta = `${userId}/${Date.now()}-pagina.${ext}`;
  const up = await fetch(`${env.VITE_SUPABASE_URL}/storage/v1/object/medios/${ruta}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      "Content-Type": mime,
      "x-upsert": "false",
    },
    body: bytes,
  });
  if (!up.ok) throw new Error("no se guardó la foto");
  const row = { user_id: userId, nombre, ruta };
  if (UUID.test(String(campaignId || ""))) row.campaign_id = campaignId;
  const saved = await fetch(`${env.VITE_SUPABASE_URL}/rest/v1/archivos`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      apikey: key,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    },
    body: JSON.stringify(row),
  });
  const inserted = await saved.json().catch(() => []);
  if (!saved.ok || !inserted?.[0]?.id) throw new Error("no se registró la foto");
  return {
    id: inserted[0].id,
    url: `${env.VITE_SUPABASE_URL}/storage/v1/object/public/medios/${ruta}`,
    nombre,
    origen: "ia",
  };
}

async function imagenParaLanding({ env, pedido, persona, titulo, userId, fotos, campaignId }) {
  const elegidas = fotosElegidas(env, fotos);
  if (elegidas.length) return { imagenes: elegidas, imagenNota: "" };
  try {
    const foto = await crearImagen(env, promptFoto(pedido, persona));
    const guardada = await publicarFoto(env, userId, foto.bytes, foto.mime, `Foto ${limpiar(titulo, 40)}`.trim(), campaignId);
    return { imagenes: [guardada], imagenNota: "" };
  } catch (error) {
    return { imagenes: [], imagenNota: notaFoto(error) };
  }
}

export async function construirLanding({ pedido, persona, apiKey }) {
  const system = [
    "Armas el texto de una landing en español para un negocio real.",
    "Usa solo lo que te contaron. Si no hay precio, fecha o garantía, no los inventes.",
    "No uses frases vacías como 'lleva tu negocio al siguiente nivel' ni 'descubre el secreto'.",
    "No uses emojis ni signos de exclamación de más.",
    "Si te dan un precio, una fecha o un lugar, tienen que aparecer escritos en el titulo, el subtitulo o el cta.",
    "Devuelve solo JSON con estas llaves:",
    "kicker (máximo 28 caracteres), titulo (máximo 72), subtitulo obligatorio (máximo 180, di para quién es),",
    "beneficios (3 objetos con titulo y texto), pasos (3 objetos con titulo y texto),",
    "prueba (una frase real, o cadena vacía si no hay prueba), cta (máximo 26).",
  ].join(" ");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [
          {
            role: "user",
            parts: [{ text: `Persona: ${limpiar(persona, 80) || "el negocio"}\nQué vende:\n${limpiar(pedido, 1500)}` }],
          },
        ],
        generationConfig: { temperature: 0.6, maxOutputTokens: 2000 },
      }),
    }
  );

  const payload = await response.json().catch(() => ({}));
  const parts = payload.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text)
    .join("")
    .trim();

  if (!response.ok || !text) {
    const reason = payload.error?.message || payload.candidates?.[0]?.finishReason || "sin texto";
    throw new Error(String(reason).slice(0, 180));
  }

  const raw = leerJson(text);
  const landing = {
    pedido: limpiar(pedido, 1500),
    kicker: limpiar(raw.kicker, 28),
    titulo: limpiar(raw.titulo, 72),
    subtitulo: limpiar(raw.subtitulo, 180),
    beneficios: puntos(raw.beneficios, 3),
    pasos: puntos(raw.pasos, 3),
    prueba: limpiar(raw.prueba, 180),
    cta: limpiar(raw.cta, 26) || "Quiero que me contacten",
  };

  if (!landing.titulo || landing.beneficios.length < 2) {
    throw new Error("incompleto");
  }
  return landing;
}

async function responderLanding(body, env, token) {
  if (!env.GEMINI_API_KEY) {
    return { status: 500, payload: { error: "Falta la llave de Gemini." } };
  }
  const usuario = await usuarioActual(env, token);
  if (!usuario) {
    return { status: 401, payload: { error: "Tu sesión venció. Entra otra vez." } };
  }

  const pedido = limpiar(body.pedido, 1500);
  if (pedido.length < 8) {
    return { status: 400, payload: { error: "Escribe un poco más. Con «vendo motos» alcanza para armar la página." } };
  }

  const campana = await campanaDe(env, token, usuario, body.campaignId);
  let dueno = usuario.id;
  if (campana?.user_id) dueno = campana.user_id;
  else if (usuario.rol === "admin" && UUID.test(String(body.userId || ""))) dueno = String(body.userId);

  try {
    const landing = await construirLanding({
      pedido,
      persona: body.persona,
      apiKey: env.GEMINI_API_KEY,
    });
    const foto = await imagenParaLanding({
      env,
      pedido,
      persona: body.persona,
      titulo: landing.titulo,
      userId: dueno,
      fotos: body.fotos,
      campaignId: campana?.id || null,
    });
    return { status: 200, payload: { landing: { ...landing, ...foto } } };
  } catch {
    return { status: 502, payload: { error: "No se pudo armar la página. Intenta de nuevo con un poco más de detalle." } };
  }
}

export async function construirFlujo({ pedido, apiKey }) {
  const system = [
    "Conviertes un pedido en una automatización corta para un panel de contactos.",
    "Devuelve solo JSON con nombre (máximo 48 caracteres) y pasos (de 1 a 4).",
    "Cada paso tiene cuando y entonces.",
    "El entonces solo puede avisar en el panel, dejar un recordatorio o pasar el contacto a contactado.",
    "No prometas enviar WhatsApp, correo ni SMS.",
    "Español, sin emojis.",
  ].join(" ");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: limpiar(pedido, 800) }] }],
        generationConfig: { temperature: 0.4, maxOutputTokens: 800 },
      }),
    }
  );
  const payload = await response.json().catch(() => ({}));
  const text = (payload.candidates?.[0]?.content?.parts || [])
    .filter((part) => part.text && !part.thought)
    .map((part) => part.text)
    .join("")
    .trim();
  if (!response.ok || !text) throw new Error("vacio");
  const raw = leerJson(text);
  const pasos = (Array.isArray(raw.pasos) ? raw.pasos : [])
    .slice(0, 4)
    .map((item) => ({ cuando: limpiar(item?.cuando, 120), entonces: limpiar(item?.entonces, 120) }))
    .filter((item) => item.cuando && item.entonces);
  const nombre = limpiar(raw.nombre, 48);
  if (!nombre || pasos.length < 1) throw new Error("incompleto");
  return { nombre, pedido: limpiar(pedido, 800), pasos };
}

async function responderFlujo(body, env, token) {
  if (!env.GEMINI_API_KEY) {
    return { status: 500, payload: { error: "Falta la llave de Gemini." } };
  }
  if (!(await sesionValida(env, token))) {
    return { status: 401, payload: { error: "Tu sesión venció. Entra otra vez." } };
  }
  const pedido = limpiar(body?.pedido, 800);
  if (pedido.length < 8) {
    return { status: 400, payload: { error: "Describe qué tiene que pasar." } };
  }
  try {
    const flujo = await construirFlujo({ pedido, apiKey: env.GEMINI_API_KEY });
    return { status: 200, payload: { flujo } };
  } catch {
    return { status: 502, payload: { error: "No se pudo armar la regla. Intenta de nuevo." } };
  }
}

export async function atender(accion, body, env, token) {
  if (accion === "chat") return responderChat(body || {}, env, token);
  if (accion === "landing") return responderLanding(body || {}, env, token);
  if (accion === "flujo") return responderFlujo(body || {}, env, token);
  return { status: 404, payload: { error: "No encontré esa acción." } };
}
