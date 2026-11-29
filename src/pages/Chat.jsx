import { useEffect, useMemo, useState } from "react";
import { supabase } from "../lib/supabase";
import { pedirIa } from "../lib/ia";
import { useStore } from "../store";
import { useI18n } from "../i18n";
import { moneda } from "../lib/moneda";
import { nombreSugerido, revisarImagen, subirMedio } from "../lib/medios";
import { Icon } from "../icons";
import { topeCampanas } from "../lib/planes";

export default function Chat() {
  const { user, campaignsFor, leadsFor } = useStore();
  const { t } = useI18n();
  const [messages, setMessages] = useState([
    {
      from: "ia",
      text: "Pregúntame por tus campañas, contactos o ventas. Respondo con los datos de este panel.",
    },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendiente, setPendiente] = useState(null);
  const [subiendo, setSubiendo] = useState(false);
  const [carpeta, setCarpeta] = useState("");
  const [docs, setDocs] = useState([]);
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
    setMessages((prev) => [
      ...prev,
      { from: "me", text: `Subí la foto «${nombre}».`, image: result.url },
      {
        from: "ia",
        text: `«${nombre}» quedó en la carpeta ${destino?.nombre || "Sin página"} de Multimedia.`,
      },
    ]);
  };

  const send = async (event) => {
    event.preventDefault();
    const question = text.trim();
    if (!question || busy) return;

    const history = [...messages, { from: "me", text: question }];
    setMessages(history);
    setText("");
    setBusy(true);

    try {
      const response = await pedirIa("chat", {
        context,
        messages: history
          .slice(1)
          .map((message) => ({ role: message.from === "me" ? "user" : "model", text: message.text })),
      });
      const payload = await response.json().catch(() => ({}));
      const answer = response.ok && payload.text ? payload.text : payload.error || "No pude responder ahora.";
      setMessages((prev) => [...prev, { from: "ia", text: answer }]);
    } catch {
      setMessages((prev) => [...prev, { from: "ia", text: "No pude conectar con el asistente. Intenta otra vez." }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page chat-page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{t("asistente")}</p>
          <h1>{t("agentes")}</h1>
        </div>
      </header>
      <div className="chat-layout">
      <div className="stack">
      <section className="panel chat-log">
        {messages.map((message, index) => (
          <p key={index} className={message.from === "me" ? "bubble mine" : "bubble"}>
            {message.image && <img src={message.image} alt="" />}
            {message.text}
          </p>
        ))}
        {busy && <p className="bubble pending">Escribiendo...</p>}
      </section>
      <form className="stack" onSubmit={send}>
        {paginas.length > 1 && (
          <label className="field">
            Carpeta de la página
            <select value={carpeta} onChange={(event) => setCarpeta(event.target.value)}>
              {paginas.map((pagina) => (
                <option key={pagina.id} value={pagina.id}>
                  {pagina.nombre}
                </option>
              ))}
            </select>
          </label>
        )}
        {pendiente && (
          <label className="field">
            Nombre de la foto
            <input
              value={pendiente.nombre}
              onChange={(event) => setPendiente((prev) => ({ ...prev, nombre: event.target.value.slice(0, 80) }))}
            />
          </label>
        )}
        {pendiente && paginas.length <= 1 && (
          <p className="muted">
            Carpeta: <span className="folder-name">{paginas[0]?.nombre || "Sin página"}</span>
          </p>
        )}
        <div className="chat-form">
          <input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Escribe una pregunta"
            disabled={busy}
          />
          <label className="btn line">
            <Icon name="image" size={18} />
            Foto
            <input type="file" accept="image/*" hidden onChange={elegir} disabled={subiendo} />
          </label>
          {pendiente ? (
            <button className="btn primary" type="button" onClick={subir} disabled={subiendo}>
              {subiendo ? "Subiendo..." : "Subir"}
            </button>
          ) : (
            <button className="btn primary" type="submit" disabled={busy || !text.trim()}>
              Enviar
            </button>
          )}
        </div>
      </form>
      </div>
      <aside className="tips-col">
        <h2>Consejos</h2>
        {[
          ["Campañas", "Pregúntame sobre cómo crear campañas de video o lanzamiento."],
          ["Datos", "Te ayudo a entender tus estadísticas y métricas."],
          ["Soporte", "Resuelvo problemas técnicos y dudas generales."],
          ["Aprendizaje", "Te guío en el uso de todas las funcionalidades."],
        ].map(([titulo, idea]) => (
          <button key={titulo} type="button" className="tip-card" onClick={() => setText(idea)}>
            <strong>{titulo}</strong>
            <span>{idea}</span>
          </button>
        ))}
      </aside>
      </div>
    </div>
  );
}
