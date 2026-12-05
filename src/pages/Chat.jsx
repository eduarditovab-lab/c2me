import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { pedirIa } from "../lib/ia";
import { useStore } from "../store";
import { moneda } from "../lib/moneda";
import { nombreSugerido, revisarImagen, subirMedio } from "../lib/medios";
import { Icon, Mark } from "../icons";
import { campanasPropias, formatoTokens, tokensGastados, topeCampanas, topeTokens } from "../lib/planes";
import { slugify } from "../store";
import { conBotonWhatsapp, botonWhatsappActivo } from "../lib/whatsappFlotante";
import Landing, { fondoPagina } from "./Landing";
import FormularioLanding from "./FormularioLanding";

function claveDe(userId) {
  return `c2m-chats:${userId}`;
}

function leerChats(userId) {
  try {
    const data = JSON.parse(localStorage.getItem(claveDe(userId)) || "[]");
    return Array.isArray(data) ? data.filter((item) => item?.id && Array.isArray(item.messages)) : [];
  } catch {
    return [];
  }
}

function tituloDe(messages, modo) {
  const primera = messages.find((item) => item.from === "me" && item.text);
  const base = primera?.text || (modo === "campana" ? "Nueva campaña" : "Chat");
  const texto = String(base).replace(/\s+/g, " ").trim();
  return texto.length > 64 ? `${texto.slice(0, 64)}…` : texto;
}

function textoEdicion(campaign) {
  const titulo = campaign.landing?.titulo || campaign.nombre;
  const enlace = `${window.location.origin}/c/${campaign.slug}`;
  return `Vamos a editar «${titulo}». El enlace es ${enlace}. Dime qué quieres cambiar del texto, las fotos o el botón. Lo guardo en esta misma campaña.`;
}

function sinLineaTokens(text) {
  return String(text || "").replace(/\n*Esta consulta usó[^\n]*/g, "").trim();
}

function acumularTokens(previos, nuevos) {
  const suma = Number(nuevos?.total || 0);
  if (!suma) return previos || null;
  const antes = Number(previos?.gastado ?? previos?.total ?? 0);
  return {
    entrada: Number(nuevos.entrada || 0),
    salida: Number(nuevos.salida || 0),
    total: suma,
    gastado: antes + suma,
  };
}

function explicarCampana(landing, slug) {
  const lista = (items) => (items || []).map((item) => item.titulo).filter(Boolean);
  const beneficios = lista(landing.beneficios);
  const pasos = lista(landing.pasos);
  const enlace = `${window.location.origin}/c/${slug}`;
  return [
    `La campaña «${landing.titulo}» ya está guardada en Campañas.`,
    landing.subtitulo ? `Va dirigida a: ${landing.subtitulo}` : "",
    beneficios.length ? `Se compone de: ${beneficios.join(", ")}.` : "",
    pasos.length ? `El recorrido es: ${pasos.join(", ")}.` : "",
    landing.cta ? `El botón dice: ${landing.cta}.` : "",
    `El enlace es ${enlace}.`,
  ].filter(Boolean).join("\n");
}

function grupoDe(fecha) {
  const dia = new Date(fecha);
  const hoy = new Date();
  const ayer = new Date();
  ayer.setDate(hoy.getDate() - 1);
  if (dia.toDateString() === hoy.toDateString()) return "Hoy";
  if (dia.toDateString() === ayer.toDateString()) return "Ayer";
  return "Anteriores";
}

export default function Chat() {
  const { user, db, campaignsFor, leadsFor, saveCampaign } = useStore();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const salir = () => {
    if (location.key !== "default") navigate(-1);
    else navigate("/app");
  };
  const [messages, setMessages] = useState([]);
  const [chats, setChats] = useState([]);
  const [activo, setActivo] = useState(null);
  const [modo, setModo] = useState(null);
  const [campaignId, setCampaignId] = useState(null);
  const [listo, setListo] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendiente, setPendiente] = useState(null);
  const [subiendo, setSubiendo] = useState(false);
  const [carpeta, setCarpeta] = useState("");
  const [docs, setDocs] = useState([]);
  const [estudio, setEstudio] = useState(false);
  const [alta, setAlta] = useState(false);
  const [nombreCampana, setNombreCampana] = useState("");
  const [aviso, setAviso] = useState("");
  const [filtro, setFiltro] = useState("");
  const [buscando, setBuscando] = useState(false);
  const [verPagina, setVerPagina] = useState(false);
  const [anchoMovil, setAnchoMovil] = useState(false);
  const [vistaClave, setVistaClave] = useState(0);
  const [notaBarra, setNotaBarra] = useState("");
  const [publicando, setPublicando] = useState(false);
  const logRef = useRef(null);
  const paginas = campaignsFor(user).filter((item) => item.userId === user?.id);
  const paginaIds = paginas.map((item) => item.id).join(",");

  useEffect(() => {
    const ids = paginaIds ? paginaIds.split(",") : [];
    if (ids.length && !ids.includes(carpeta)) setCarpeta(ids[0]);
  }, [paginaIds, carpeta]);

  useEffect(() => {
    supabase
      .from("documentos_ia")
      .select("nombre,texto")
      .order("created_at", { ascending: false })
      .limit(8)
      .then(({ data }) => setDocs(data || []));
  }, []);

  useEffect(() => {
    if (!user?.id) return;
    setChats(leerChats(user.id));
    setListo(true);
  }, [user?.id]);

  useEffect(() => {
    if (!listo || !user?.id) return;
    localStorage.setItem(claveDe(user.id), JSON.stringify(chats.slice(0, 40)));
  }, [chats, listo, user?.id]);

  useEffect(() => {
    const caja = logRef.current;
    if (caja) caja.scrollTop = caja.scrollHeight;
  }, [messages, busy]);

  const guardarTurno = (id, next, extra = {}) => {
    setChats((prev) => {
      const previo = prev.find((chat) => chat.id === id) || {};
      const modoChat = extra.modo ?? previo.modo ?? null;
      const item = {
        modo: modoChat,
        campaignId: Object.prototype.hasOwnProperty.call(extra, "campaignId") ? extra.campaignId : (previo.campaignId ?? null),
        id,
        title: tituloDe(next, modoChat),
        updated: Date.now(),
        messages: next,
      };
      return [item, ...prev.filter((chat) => chat.id !== id)].slice(0, 40);
    });
  };

  const irInicio = () => {
    if (busy || subiendo) return;
    setEstudio(false);
    setVerPagina(false);
    setActivo(null);
    setModo(null);
    setCampaignId(null);
    setMessages([]);
    setText("");
    setPendiente(null);
    setFiltro("");
    setBuscando(false);
    setAlta(false);
    setNombreCampana("");
    setAviso("");
  };

  const empezarNuevo = () => {
    if (busy || subiendo) return;
    setEstudio(false);
    setVerPagina(false);
    setActivo(null);
    setModo(null);
    setCampaignId(null);
    setMessages([]);
    setText("");
    setPendiente(null);
    setAlta(true);
    setNombreCampana("");
    setAviso("");
  };

  const crearCampana = async (event) => {
    event.preventDefault();
    const nombreNuevo = nombreCampana.trim();
    if (!nombreNuevo || busy) return;
    const tope = topeCampanas(user);
    const usadas = campanasPropias(user, db.campaigns);
    if (tope !== null && usadas >= tope) {
      setAviso(`Tu plan permite ${tope} ${tope === 1 ? "campaña" : "campañas"}. No puedo guardar otra.`);
      return;
    }
    setBusy(true);
    setAviso("");
    let slug = slugify(nombreNuevo) || `campana-${Date.now().toString(36)}`;
    if (db.campaigns.some((item) => item.slug === slug)) slug = `${slug}-${String(user.id).slice(0, 4)}`;
    const result = await saveCampaign({
      userId: user.id,
      tipo: "video",
      nombre: nombreNuevo.slice(0, 48),
      slug,
      titular: nombreNuevo.slice(0, 80),
      mensaje: "",
      whatsapp: user.whatsapp || "",
      estado: "activa",
      landing: null,
    });
    setBusy(false);
    if (!result.ok) {
      setAviso("No pude guardar la campaña. Intenta otra vez.");
      return;
    }
    const id = crypto.randomUUID();
    const inicio = [{
      from: "ia",
      text: `La campaña «${nombreNuevo}» ya está creada. Cuéntame qué ofreces, a quién va dirigida y qué quieres que haga quien entre. Con eso armo la página.`,
    }];
    setActivo(id);
    setModo("campana");
    setCampaignId(result.campaign.id);
    setMessages(inicio);
    setAlta(false);
    setNombreCampana("");
    setEstudio(true);
    setVerPagina(false);
    guardarTurno(id, inicio, { modo: "campana", campaignId: result.campaign.id });
  };

  const abrir = (chat) => {
    if (busy || subiendo || (estudio && chat.id === activo)) return;
    setActivo(chat.id);
    setModo(chat.modo || null);
    setCampaignId(chat.campaignId || null);
    setMessages(chat.messages);
    setText("");
    setPendiente(null);
    setEstudio(true);
    setVerPagina(false);
  };

  useEffect(() => {
    if (!listo || params.get("nueva") !== "1") return;
    setParams({}, { replace: true });
    setAlta(true);
    setEstudio(false);
  }, [listo, params, setParams]);

  const campanaPedida = params.get("campana");
  const pedidoAtendido = useRef("");
  useEffect(() => {
    if (!listo || !user || !campanaPedida || pedidoAtendido.current === campanaPedida) return;
    const visibles = user.rol === "admin" || user.rol === "soporte"
      ? db.campaigns
      : db.campaigns.filter((item) => item.userId === user.id);
    const campaign = visibles.find((item) => item.id === campanaPedida);
    if (!campaign) {
      pedidoAtendido.current = campanaPedida;
      setParams({}, { replace: true });
      return;
    }
    pedidoAtendido.current = campanaPedida;
    setParams({}, { replace: true });
    const previo = chats.find((chat) => chat.modo === "campana" && chat.campaignId === campaign.id);
    if (previo) {
      setActivo(previo.id);
      setModo("campana");
      setCampaignId(campaign.id);
      setMessages(previo.messages);
      setText("");
      setPendiente(null);
      setEstudio(true);
      return;
    }
    const id = crypto.randomUUID();
    const inicio = [{ from: "ia", text: textoEdicion(campaign) }];
    setActivo(id);
    setModo("campana");
    setCampaignId(campaign.id);
    setMessages(inicio);
    setText("");
    setPendiente(null);
    setEstudio(true);
    setChats((prev) => [{
      id,
      modo: "campana",
      campaignId: campaign.id,
      title: campaign.nombre || campaign.landing?.titulo || "Campaña",
      updated: Date.now(),
      messages: inicio,
    }, ...prev].slice(0, 40));
  }, [listo, user, campanaPedida, db.campaigns, chats, setParams]);

  const context = useMemo(() => {
    const campaigns = campaignsFor(user);
    const leads = leadsFor(user);
    const count = (estado) => leads.filter((lead) => lead.estado === estado).length;
    const vendido = leads.reduce((total, lead) => total + (lead.monto || 0), 0);
    const sites = campaigns
      .map((campaign) => `${campaign.nombre}: ${campaign.visitas} visitas, ${campaign.estado}`)
      .join("; ");
    const plan =
      user?.rol === "admin"
        ? "Administrador. Ve los contactos de todas las cuentas."
        : user?.rol === "soporte"
          ? "Soporte. Ve las campañas y los contactos, sin editar cuentas."
          : `${String(user?.membresia || "Contact2me Demo").replace("Contact2me ", "")}. Solo ve sus propios contactos.${
              topeCampanas(user) !== null ? ` Su plan permite ${topeCampanas(user)} ${topeCampanas(user) === 1 ? "campaña" : "campañas"}.` : ""
            }`;
    const people = leads
      .slice(0, 40)
      .map((lead) => {
        const campaign = campaigns.find((item) => item.id === lead.campaignId);
        const cuando = new Date(lead.fecha).toLocaleDateString("es-CR");
        const venta = lead.monto > 0 ? ` | venta ${moneda(lead.monto)}` : "";
        return `${lead.nombre} | ${lead.estado} | llegó ${cuando} | ${campaign?.nombre || "sin campaña"}${venta}`;
      })
      .join("\n");

    return [
      `Usuario: ${user?.nombre || "sin nombre"}. Plan: ${plan}`,
      `Campañas: ${sites || "ninguna"}.`,
      `Contactos: ${leads.length}. Nuevos: ${count("nuevo")}. Contactados: ${count("contactado")}. Cerrados: ${count("cerrado")}.`,
      `Vendido: ${moneda(vendido)}.`,
      "Lista. La fecha es el día en que la persona dejó sus datos:",
      people || "Ninguno.",
      docs.length
        ? `Documentos internos:\n${docs.map((item) => `${item.nombre}: ${String(item.texto || "").slice(0, 1500)}`).join("\n").slice(0, 6000)}`
        : "Sin documentos internos.",
    ].join("\n");
  }, [campaignsFor, leadsFor, user, docs]);

  const elegir = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const aviso = revisarImagen(file);
    if (aviso) return;
    setPendiente({ file, nombre: nombreSugerido(file) });
  };

  const subir = async () => {
    if (!pendiente?.file || subiendo) return;
    setSubiendo(true);
    const destino = paginas.find((item) => item.id === carpeta) || paginas[0];
    const result = await subirMedio(user.id, pendiente.file, pendiente.nombre, destino?.id || null);
    setSubiendo(false);
    if (!result.ok) {
      setMessages((prev) => [...prev, { from: "ia", text: "No se pudo guardar la foto en Multimedia." }]);
      return;
    }
    const nombre = result.nombre;
    setPendiente(null);
    const id = activo || crypto.randomUUID();
    const next = [
      ...messages,
      { from: "me", text: `Subí la foto «${nombre}».`, image: result.url },
      {
        from: "ia",
        text: `«${nombre}» quedó en la carpeta ${destino?.nombre || "Sin página"} de Multimedia.`,
      },
    ];
    setActivo(id);
    setMessages(next);
    setEstudio(true);
    guardarTurno(id, next);
  };

  const send = async (event, extra = {}) => {
    event.preventDefault();
    const question = String(extra.texto ?? text).trim();
    if (!question || busy) return;

    const modoUsado = extra.modo !== undefined ? extra.modo : modo;
    const campanaUsada = Object.prototype.hasOwnProperty.call(extra, "campaignId") ? extra.campaignId : campaignId;
    if (extra.modo !== undefined) setModo(extra.modo);
    if (Object.prototype.hasOwnProperty.call(extra, "campaignId")) setCampaignId(extra.campaignId);
    setEstudio(true);
    setVerPagina(false);

    const id = activo || crypto.randomUUID();
    const history = [...messages, { from: "me", text: question }];
    const creando = modoUsado === "campana" && !campanaUsada;
    setActivo(id);
    setMessages(history);
    guardarTurno(id, history, creando ? { modo: "campana", campaignId: null } : {});
    setText("");
    setBusy(true);

    let answer = "No pude conectar con el asistente. Intenta otra vez.";
    let creada = null;
    try {
      if (creando) {
        const tope = topeCampanas(user);
        const usadas = campanasPropias(user, db.campaigns);
        if (tope !== null && usadas >= tope) {
          answer = `Tu plan permite ${tope} ${tope === 1 ? "campaña" : "campañas"}. No puedo guardar otra.`;
        } else {
          const response = await pedirIa("landing", {
            pedido: question,
            persona: user.nombre,
            userId: user.id,
          });
          const payload = await response.json().catch(() => ({}));
          const landing = payload.landing
            ? { ...payload.landing, tokens: acumularTokens(null, payload.tokens) }
            : null;
          if (!response.ok || !landing?.titulo) {
            answer = payload.error || "No pude armar la campaña. Cuéntame un poco más qué ofreces.";
          } else {
            let slug = slugify(landing.titulo);
            if (db.campaigns.some((item) => item.slug === slug)) slug = `${slug}-${String(user.id).slice(0, 4)}`;
            const result = await saveCampaign({
              userId: user.id,
              tipo: "video",
              nombre: landing.titulo.slice(0, 48),
              slug,
              titular: landing.titulo,
              mensaje: landing.subtitulo || "",
              whatsapp: user.whatsapp || "",
              estado: "activa",
              landing: conBotonWhatsapp(landing),
            });
            if (!result.ok) {
              answer = "La página quedó lista, pero no pude guardarla en Campañas. Intenta otra vez.";
            } else {
              creada = result.campaign.id;
              answer = explicarCampana(landing, result.campaign.slug);
            }
          }
        }
      } else if (modoUsado === "campana" && campanaUsada) {
        const actual = db.campaigns.find((item) => item.id === campanaUsada);
        if (!actual) {
          answer = "No encontré esa campaña.";
        } else {
          const pideFotos = /foto|imagen|ilustr|visual|banner|hero|portada|galeria|mosaico|equipo/i.test(question);
          const response = await pedirIa("landing", {
            pedido: question,
            persona: user.nombre,
            userId: user.id,
            regenerar: pideFotos,
            actual: {
              pedido: actual.landing?.pedido || "",
              kicker: actual.landing?.kicker || "",
              titulo: actual.landing?.titulo || actual.titular || actual.nombre,
              subtitulo: actual.landing?.subtitulo || actual.mensaje || "",
              beneficios: actual.landing?.beneficios || [],
              pasos: actual.landing?.pasos || [],
              prueba: actual.landing?.prueba || "",
              cta: actual.landing?.cta || "",
              fondo: actual.landing?.fondo || "",
              footer: actual.landing?.footer || "",
              banner: Boolean(actual.landing?.banner),
              extras: actual.landing?.extras || {},
            },
          });
          const payload = await response.json().catch(() => ({}));
          const landing = payload.landing
            ? { ...payload.landing, tokens: acumularTokens(actual.landing?.tokens, payload.tokens) }
            : null;
          if (!response.ok || !landing?.titulo) {
            answer = payload.error || "No pude aplicar el cambio. Dímelo de otra forma.";
          } else {
            const imagenes = pideFotos && landing.imagenes?.length
              ? landing.imagenes
              : (actual.landing?.imagenes || []);
            const result = await saveCampaign({
              id: actual.id,
              userId: actual.userId,
              tipo: actual.tipo,
              nombre: landing.titulo.slice(0, 48),
              slug: actual.slug,
              titular: landing.titulo,
              mensaje: landing.subtitulo || "",
              whatsapp: actual.whatsapp || (botonWhatsappActivo() ? user.whatsapp || "" : ""),
              estado: actual.estado || "activa",
              pixel: actual.pixel || "",
              brevo: actual.brevo || "",
              landing: conBotonWhatsapp({ ...landing, imagenes, imagenNota: imagenes.length ? "" : landing.imagenNota }),
            });
            answer = result.ok
              ? `Listo. Actualicé «${landing.titulo}» en Campañas.\nEl enlace sigue siendo ${window.location.origin}/c/${actual.slug}.`
              : "Entendí el cambio, pero no pude guardarlo. Intenta otra vez.";
          }
        }
      } else {
        const response = await pedirIa("chat", {
          context,
          messages: history.map((message) => ({ role: message.from === "me" ? "user" : "model", text: message.text })),
        });
        const payload = await response.json().catch(() => ({}));
        answer = response.ok && payload.text ? payload.text : payload.error || "No pude responder ahora.";
      }
    } catch {
      answer = "No pude conectar con el asistente. Intenta otra vez.";
    }
    if (creada) setCampaignId(creada);
    const next = [...history, { from: "ia", text: answer }];
    setMessages(next);
    guardarTurno(id, next, creada ? { modo: "campana", campaignId: creada } : {});
    setBusy(false);
  };

  const consulta = filtro.trim().toLowerCase();
  const grupos = consulta
    ? [{ etiqueta: "Resultados", items: chats.filter((chat) => chat.title.toLowerCase().includes(consulta)) }]
        .filter((grupo) => grupo.items.length)
    : ["Hoy", "Ayer", "Anteriores"]
        .map((etiqueta) => ({ etiqueta, items: chats.filter((chat) => grupoDe(chat.updated) === etiqueta) }))
        .filter((grupo) => grupo.items.length);
  const nombre = (user?.nombre || "").split(" ")[0] || "";
  const campanaVista = db.campaigns.find((item) => item.id === campaignId) || null;
  const gastadoTokens = tokensGastados(db.campaigns, user?.id);
  const cupoTokens = topeTokens(user);
  const marcaTokens = (
    <span className="studio-tokens" title="Cupo del plan y tokens gastados">
      {cupoTokens != null ? `${formatoTokens(cupoTokens)} / ${formatoTokens(gastadoTokens)} tokens` : `${formatoTokens(gastadoTokens)} tokens`}
    </span>
  );
  const alTecla = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };
  const fotoPendiente = pendiente && (
    <div className="chat-file">
      <input
        value={pendiente.nombre}
        onChange={(event) => setPendiente((prev) => ({ ...prev, nombre: event.target.value.slice(0, 80) }))}
        aria-label="Nombre de la foto"
      />
      {paginas.length > 1 && (
        <select value={carpeta} onChange={(event) => setCarpeta(event.target.value)} aria-label="Carpeta">
          {paginas.map((pagina) => (
            <option key={pagina.id} value={pagina.id}>{pagina.nombre}</option>
          ))}
        </select>
      )}
    </div>
  );
  const clip = (
    <label className="chat-clip" aria-label="Adjuntar foto">
      <Icon name="image" size={18} />
      <input type="file" accept="image/*" hidden onChange={elegir} disabled={subiendo || busy} />
    </label>
  );
  const enviar = pendiente ? (
    <button className="chat-send" type="button" onClick={subir} disabled={subiendo} aria-label="Subir foto">
      {subiendo ? "…" : "↑"}
    </button>
  ) : null;

  const proyectos = (
    <div className="lovable-projects">
      {grupos.length === 0 ? (
        <p className="lovable-empty">{consulta ? "Ningún proyecto coincide." : "Tus páginas aparecen aquí."}</p>
      ) : (
        grupos.map((grupo) => (
          <div key={grupo.etiqueta} className="chat-group">
            <p>{grupo.etiqueta}</p>
            {grupo.items.map((chat) => (
              <button
                key={chat.id}
                type="button"
                className={chat.id === activo ? "chat-item on" : "chat-item"}
                onClick={() => abrir(chat)}
              >
                {chat.title}
              </button>
            ))}
          </div>
        ))
      )}
    </div>
  );

  const enlacePublico = campanaVista?.slug ? `${window.location.origin}/c/${campanaVista.slug}` : "";
  const marcarNota = (texto) => {
    setNotaBarra(texto);
    window.setTimeout(() => setNotaBarra((actual) => (actual === texto ? "" : actual)), 1600);
  };
  const copiarEnlace = async () => {
    if (!enlacePublico) return;
    try {
      await navigator.clipboard.writeText(enlacePublico);
      marcarNota("Enlace copiado");
    } catch {
      marcarNota("No se pudo copiar");
    }
  };
  const compartir = async () => {
    if (!enlacePublico) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: campanaVista?.nombre || "Campaña", url: enlacePublico });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }
    copiarEnlace();
  };
  const publicar = async () => {
    if (!campanaVista?.landing?.titulo || publicando) return;
    if (campanaVista.estado === "pausada") {
      setPublicando(true);
      const result = await saveCampaign({
        id: campanaVista.id,
        userId: campanaVista.userId,
        tipo: campanaVista.tipo,
        nombre: campanaVista.nombre,
        slug: campanaVista.slug,
        titular: campanaVista.titular || "",
        mensaje: campanaVista.mensaje || "",
        whatsapp: campanaVista.whatsapp || "",
        estado: "activa",
        pixel: campanaVista.pixel || "",
        brevo: campanaVista.brevo || "",
        landing: campanaVista.landing,
      });
      setPublicando(false);
      if (!result.ok) {
        marcarNota("No se pudo publicar");
        return;
      }
    }
    if (enlacePublico) window.open(enlacePublico, "_blank", "noopener");
    marcarNota("Publicada");
  };

  if (!estudio) {
    return (
      <div className="page chat-page lovable">
        <aside className="lovable-side" aria-label="Proyectos">
          <Link to="/app" className="lovable-brand">
            <Mark size={28} />
            <strong>c2-me.app</strong>
          </Link>
          <nav className="lovable-nav">
            <button type="button" onClick={salir}>
              <Icon name="back" size={16} />
              Volver
            </button>
            <button type="button" className={alta ? "on" : ""} onClick={empezarNuevo}>
              <Icon name="plus" size={16} />
              Nuevo
            </button>
            <button type="button" className={buscando ? "on" : ""} onClick={() => setBuscando((valor) => !valor)}>
              <Icon name="search" size={16} />
              Buscar
            </button>
          </nav>
          {buscando && (
            <input
              className="lovable-search"
              value={filtro}
              onChange={(event) => setFiltro(event.target.value)}
              placeholder="Buscar proyecto"
              aria-label="Buscar proyecto"
              autoFocus
            />
          )}
          <p className="lovable-label">Proyectos</p>
          {proyectos}
          <button
            type="button"
            className="lovable-user"
            onClick={(event) => {
              window.dispatchEvent(new CustomEvent("c2m-cuenta", { detail: { rect: event.currentTarget.getBoundingClientRect() } }));
            }}
          >
            {user?.fotoUrl ? <img src={user.fotoUrl} alt="" /> : <Mark size={28} />}
            <span>{user?.nombre || "Tu cuenta"}</span>
          </button>
        </aside>

        <main className="lovable-main">
          {alta ? (
            <>
              <h1>Nueva campaña</h1>
              <p className="lovable-lead">Primero se crea la campaña. El chat sigue cuando ya está guardada.</p>
              <form className="lovable-box" onSubmit={crearCampana}>
                <label className="lovable-field">
                  <span>Nombre</span>
                  <input
                    value={nombreCampana}
                    onChange={(event) => setNombreCampana(event.target.value.slice(0, 48))}
                    placeholder="Nombre de la campaña"
                    aria-label="Nombre de la campaña"
                    autoFocus
                    disabled={busy}
                  />
                </label>
                {aviso && <p className="lovable-aviso">{aviso}</p>}
                <div className="lovable-actions">
                  <button className="lovable-cancel" type="button" onClick={irInicio} disabled={busy}>
                    Cancelar
                  </button>
                  <button className="lovable-start" type="submit" disabled={busy || !nombreCampana.trim()}>
                    {busy ? "Guardando…" : "Crear campaña"}
                  </button>
                </div>
              </form>
            </>
          ) : (
            <>
              <h1>{nombre ? `¿Qué creamos, ${nombre}?` : "¿Qué creamos?"}</h1>
              <p className="lovable-lead">Pulsa Nuevo y crea la campaña. Después seguimos en el chat.</p>
              <button type="button" className="lovable-start" onClick={empezarNuevo}>
                <Icon name="plus" size={18} />
                Nuevo
              </button>
            </>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className={verPagina ? "page chat-page chat-studio ver-pagina" : "page chat-page chat-studio"}>
      <section className="studio-chat" aria-label="Chat">
        <header className="studio-chat-head">
          <button type="button" className="studio-back" onClick={irInicio}>
            <Icon name="back" size={18} />
            Volver
          </button>
          {marcaTokens}
          <button type="button" className="studio-switch" onClick={() => setVerPagina(true)}>
            Vista previa
          </button>
        </header>
        <div className="chat-log" ref={logRef}>
          {messages.map((message, index) => (
            <p key={index} className={message.from === "me" ? "bubble mine" : "bubble"}>
              {message.image && <img src={message.image} alt="" />}
              {sinLineaTokens(message.text)}
            </p>
          ))}
          {busy && <p className="bubble pending">Escribiendo...</p>}
        </div>
        <form className="chat-composer" onSubmit={send}>
          {fotoPendiente}
          <div className="chat-dock">
            {clip}
            <textarea
              rows={1}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={alTecla}
              placeholder={campaignId ? "Dime qué quieres cambiar" : "Describe la página"}
              disabled={busy || subiendo}
            />
            {enviar || (
              <button className="chat-send" type="submit" disabled={busy || !text.trim()} aria-label="Enviar">
                ↑
              </button>
            )}
          </div>
        </form>
      </section>

      <section
        className="studio-preview"
        aria-label="Vista previa"
        style={fondoPagina(campanaVista?.landing) ? { background: fondoPagina(campanaVista.landing) } : undefined}
      >
        <header className="studio-preview-bar">
          <div className="preview-left">
            <button type="button" className="studio-back" onClick={irInicio}>
              <Icon name="back" size={16} />
              Volver
            </button>
            <span className="preview-pill">
              <Icon name="globe" size={15} />
              Vista previa
            </span>
            <button type="button" className="preview-icon" onClick={copiarEnlace} disabled={!enlacePublico} aria-label="Copiar enlace">
              <Icon name="copy" size={16} />
            </button>
            <button type="button" className="studio-switch" onClick={() => setVerPagina(false)}>
              Chat
            </button>
            {marcaTokens}
          </div>
          <div className="preview-center">
            <button
              type="button"
              className={anchoMovil ? "preview-icon on" : "preview-icon"}
              onClick={() => setAnchoMovil((valor) => !valor)}
              aria-label={anchoMovil ? "Ver en escritorio" : "Ver en teléfono"}
            >
              <Icon name="monitor" size={16} />
            </button>
            <button type="button" className="preview-icon" onClick={() => setVistaClave((valor) => valor + 1)} aria-label="Actualizar vista">
              <Icon name="refresh" size={16} />
            </button>
            <select className="preview-page" aria-label="Página" value="inicio" onChange={() => {}}>
              <option value="inicio">{campanaVista?.landing?.titulo || campanaVista?.nombre || "Página de inicio"}</option>
            </select>
            <a
              className="preview-icon"
              href={enlacePublico || undefined}
              target="_blank"
              rel="noreferrer"
              aria-label="Abrir la página"
              aria-disabled={!enlacePublico}
              onClick={(event) => { if (!enlacePublico) event.preventDefault(); }}
            >
              <Icon name="external" size={15} />
            </a>
          </div>
          <div className="preview-actions">
            <button type="button" className="preview-share" onClick={compartir} disabled={!enlacePublico}>
              {notaBarra || "Compartir"}
            </button>
            <Link className="preview-upgrade" to="/app/suscripciones">
              <Icon name="bolt" size={14} />
              Mejorar plan
            </Link>
            <button type="button" className="preview-publish" onClick={publicar} disabled={!campanaVista?.landing?.titulo || publicando}>
              {publicando ? "Publicando…" : campanaVista?.landing?.titulo && campanaVista.estado !== "pausada" ? "Publicada" : "Publicar"}
            </button>
          </div>
        </header>
        <div className={anchoMovil ? "studio-frame movil" : "studio-frame"} key={vistaClave}>
          {campanaVista?.landing?.titulo ? (
            <div
              className="public with-landing studio-public"
              style={fondoPagina(campanaVista.landing) ? { background: fondoPagina(campanaVista.landing) } : undefined}
            >
              <div className="public-wrap">
                <Landing
                  landing={campanaVista.landing}
                  person={{
                    nombre: user?.nombre || "",
                    instagram: user?.instagram || "",
                    facebook: user?.facebook || "",
                    tiktok: user?.tiktok || "",
                  }}
                  whatsapp={campanaVista.whatsapp || user?.whatsapp || ""}
                >
                  <FormularioLanding landing={campanaVista.landing} disabled />
                </Landing>
              </div>
            </div>
          ) : (
            <div className="studio-wait">
              <p>{busy ? "Estoy armando la página. La vista previa aparece aquí." : "La vista previa de la página aparece aquí en cuanto quede lista."}</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
