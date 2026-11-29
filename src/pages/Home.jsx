import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { demoDaysLeft, useStore } from "../store";
import { Icon } from "../icons";
import { moneda } from "../lib/moneda";
import { embedDe } from "../lib/video";

const RANGES = [
  { id: "7", label: "Últimos 7 días", days: 7 },
  { id: "30", label: "Últimos 30 días", days: 30 },
  { id: "90", label: "Últimos 90 días", days: 90 },
  { id: "todo", label: "Todo el tiempo", days: null },
];

const STAGES = [
  { id: "nuevo", label: "Nuevos" },
  { id: "contactado", label: "Contactados" },
  { id: "cerrado", label: "Cerrados" },
];

function Donut({ value }) {
  const size = 112;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(100, Math.max(0, value)) / 100) * circumference;

  return (
    <svg className="donut" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--track)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="var(--accent)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference - filled}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" className="donut-value">
        {value}%
      </text>
    </svg>
  );
}

export default function Home() {
  const { user, campaignsFor, leadsFor } = useStore();
  const [range, setRange] = useState("30");
  const [video, setVideo] = useState("");
  const [cuentas, setCuentas] = useState(0);
  const [videoGuardado, setVideoGuardado] = useState(false);
  const [referidos, setReferidos] = useState(0);

  useEffect(() => {
    supabase
      .from("ajustes")
      .select("valor")
      .eq("clave", "video_inicio")
      .maybeSingle()
      .then(({ data }) => setVideo(data?.valor || ""));
    if (user.rol === "admin") {
      supabase
        .from("perfiles")
        .select("id", { count: "exact", head: true })
        .then(({ count }) => setCuentas(count || 0));
    } else {
      supabase
        .from("referidos")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .then(({ count }) => setReferidos(count || 0));
    }
  }, [user.rol, user.id]);

  const guardarVideo = async (event) => {
    event.preventDefault();
    setVideoGuardado(false);
    const { error } = await supabase.from("ajustes").upsert({ clave: "video_inicio", valor: video.trim() });
    if (!error) setVideoGuardado(true);
  };

  const campaigns = campaignsFor(user);
  const allLeads = leadsFor(user);
  const activeRange = RANGES.find((item) => item.id === range) || RANGES[1];

  const leads = useMemo(() => {
    if (!activeRange.days) return allLeads;
    const limit = Date.now() - activeRange.days * 86400000;
    return allLeads.filter((lead) => new Date(lead.fecha).getTime() >= limit);
  }, [allLeads, activeRange]);

  const counts = useMemo(
    () =>
      STAGES.reduce((acc, stage) => {
        acc[stage.id] = leads.filter((lead) => lead.estado === stage.id).length;
        return acc;
      }, {}),
    [leads]
  );

  const planNombre = String(user.membresia || "").replace("Contact2me ", "");
  const diasDemo = demoDaysLeft(user);
  const visits = campaigns.reduce((sum, item) => sum + item.visitas, 0);
  const closed = counts.cerrado || 0;
  const vendido = leads.reduce((total, lead) => total + (lead.monto || 0), 0);
  const conversion = leads.length ? Math.round((closed / leads.length) * 100) : 0;

  const funnel = [
    { label: "Visitas a tus sitios", value: visits },
    { label: "Dejaron sus datos", value: leads.length },
    { label: "Ya contactados", value: (counts.contactado || 0) + closed },
    { label: "Cerrados", value: closed },
  ];
  const funnelTop = Math.max(1, ...funnel.map((step) => step.value));
  const stageTop = Math.max(1, ...STAGES.map((stage) => counts[stage.id] || 0));
  const recientes = [...leads].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)).slice(0, 5);
  const propias = campaigns.filter((item) => item.userId === user.id);
  const nuevos = allLeads.filter((lead) => lead.estado === "nuevo").length;
  const paso = user.rol === "admin" || user.rol === "soporte"
    ? null
    : propias.length === 0
      ? { titulo: "Crea tu primer sitio", texto: "Es la página donde la gente deja sus datos.", to: "/app/campanas/nueva", boton: "Crear sitio" }
      : allLeads.length === 0
        ? { titulo: "Comparte tu enlace", texto: `Tu sitio está en /c/${propias[0].slug}. Cuando alguien deje sus datos, aparece aquí.`, to: `/c/${propias[0].slug}`, boton: "Ver mi sitio", afuera: true }
        : nuevos > 0
          ? { titulo: `Tienes ${nuevos} ${nuevos === 1 ? "contacto nuevo" : "contactos nuevos"}`, texto: "Escríbeles y márcalos como contactados.", to: "/app/leads", boton: "Ver contactos" }
          : null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Tablero</h1>
          <p className="muted">{activeRange.label}</p>
        </div>
        <div className="head-tools">
          <label className="range">
            <Icon name="calendar" size={16} />
            <select value={range} onChange={(event) => setRange(event.target.value)}>
              {RANGES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <Link to="/app/campanas/nueva" className="btn primary slim">
            <Icon name="plus" size={16} />
            Nuevo
          </Link>
        </div>
      </header>

      {paso && (
        <section className="panel next-step">
          <div>
            <p className="eyebrow">Lo siguiente</p>
            <h2>{paso.titulo}</h2>
            <p className="muted">{paso.texto}</p>
          </div>
          {paso.afuera ? (
            <a className="btn primary slim" href={paso.to} target="_blank" rel="noreferrer">{paso.boton}</a>
          ) : (
            <Link className="btn primary slim" to={paso.to}>{paso.boton}</Link>
          )}
        </section>
      )}

      <section className="panel stack" id="video-inicio">
        <div className="panel-head">
          <h2>Inicio</h2>
          {user.rol === "admin" ? (
            <span className="muted">{cuentas} cuentas</span>
          ) : (
            <span className="muted">{user.codigo || ""}</span>
          )}
        </div>
        {user.rol !== "admin" && (
          <div className="account-line">
            {planNombre && <span className="pill">{planNombre}</span>}
            {diasDemo !== null && (
              <span className={diasDemo === 0 ? "pill danger" : "pill warn"}>
                {diasDemo === 0 ? "Demo finalizada" : `${diasDemo} días de prueba`}
              </span>
            )}
            <span className="pill">
              {allLeads.length} {allLeads.length === 1 ? "contacto" : "contactos"}
            </span>
            <span className="pill">
              {referidos} {referidos === 1 ? "referido" : "referidos"}
            </span>
          </div>
        )}
        {embedDe(video) ? (
          <iframe className="home-video" src={embedDe(video)} title="Video de inicio" allowFullScreen />
        ) : (
          <p className="muted">Todavía no hay video de inicio.</p>
        )}
        {user.rol === "admin" && (
          <form className="stack" onSubmit={guardarVideo}>
            <label className="field">
              Enlace de YouTube o Vimeo
              <input value={video} onChange={(event) => setVideo(event.target.value)} placeholder="https://" />
            </label>
            {videoGuardado && <p className="muted">Guardado.</p>}
            <button className="btn line" type="submit">Guardar video</button>
          </form>
        )}
      </section>

      {user.rol === "admin" && (
        <div className="quick-grid">
          <button type="button" className="panel quick" onClick={() => document.getElementById("video-inicio")?.scrollIntoView({ behavior: "smooth" })}>
            <Icon name="sparkle" size={22} />
            <strong>Editar video de inicio</strong>
            <span>Pega el enlace de YouTube o Vimeo.</span>
          </button>
          <Link className="panel quick" to="/app/academia">
            <Icon name="academy" size={22} />
            <strong>Crear cursos</strong>
            <span>Publica lecciones según el plan.</span>
          </Link>
          <Link className="panel quick" to="/app/leads">
            <Icon name="users" size={22} />
            <strong>Leads</strong>
            <span>Revisa quién dejó sus datos.</span>
          </Link>
          <Link className="panel quick" to="/app/reportes">
            <Icon name="chart" size={22} />
            <strong>Informes</strong>
            <span>Compara visitas y cierres.</span>
          </Link>
        </div>
      )}

      <section className="dash-top">
        <article className="panel">
          <div className="panel-head">
            <h2>Estado</h2>
            <Link to="/app/clientes-potenciales">Ver etapas</Link>
          </div>
          {leads.length === 0 ? (
            <p className="muted">No hay contactos en este periodo.</p>
          ) : (
            <div className="stack tight">
              {STAGES.map((stage) => {
                const count = counts[stage.id] || 0;
                return (
                  <div className={`bar-row stage-${stage.id}`} key={stage.id}>
                    <span>{stage.label}</span>
                    <div className="bar">
                      <span style={{ width: `${(count / stageTop) * 100}%` }} />
                    </div>
                    <em>{count}</em>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="panel metric">
          <h2>Valor</h2>
          <strong>{moneda(vendido)}</strong>
          <small>
            {closed} {closed === 1 ? "venta cerrada" : "ventas cerradas"}
          </small>
        </article>

        <article className="panel metric">
          <h2>Conversión</h2>
          <Donut value={conversion} />
          <small>
            {closed} de {leads.length} llegaron al cierre
          </small>
        </article>
      </section>

      <div className="dash-split">
        <section className="panel">
          <div className="panel-head">
            <h2>Embudo</h2>
            <span className="muted">{visits} visitas</span>
          </div>
          <div className="funnel">
            {funnel.map((step) => (
              <div className="funnel-step" key={step.label}>
                <span className="funnel-label">{step.label}</span>
                <div className="funnel-track">
                  <span style={{ width: `${Math.max(4, (step.value / funnelTop) * 100)}%` }}>{step.value}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Etapas</h2>
            <span className="muted">{leads.length}</span>
          </div>
          <div className="stage-list">
            {STAGES.map((stage) => (
              <div key={stage.id} className={`stage-${stage.id}`}>
                <strong>{counts[stage.id] || 0}</strong>
                <span>{stage.label}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="sheet">
        <div className="sheet-head cols-3">
          <span>Contactos recientes</span>
          <span>Fecha</span>
          <span>Estado</span>
        </div>
        {recientes.map((lead) => (
          <Link key={lead.id} to={`/app/leads/${lead.id}`} className="sheet-row cols-3">
            <strong>{lead.nombre}</strong>
            <span>{new Date(lead.fecha).toLocaleDateString("es-CR")}</span>
            <span className={lead.estado}>{lead.estado}</span>
          </Link>
        ))}
        {recientes.length === 0 && <p className="sheet-empty">Cuando alguien deje sus datos, aparece aquí.</p>}
      </section>
    </div>
  );
}
