import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useStore } from "../store";

export function Referidos() {
  const { user } = useStore();
  const [aviso, setAviso] = useState("");
  const [correo, setCorreo] = useState("");
  const [lista, setLista] = useState([]);

  const cargar = async () => {
    const { data } = await supabase.from("referidos").select("id, correo, created_at").order("created_at", { ascending: false });
    setLista(data || []);
  };

  useEffect(() => {
    cargar();
  }, []);

  const exportar = () => {
    if (!lista.length) {
      setAviso("No hay referidos para exportar.");
      return;
    }
    const lineas = ["correo,fecha", ...lista.map((item) => `"${item.correo}","${item.created_at}"`)];
    const blob = new Blob([lineas.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "referidos.csv";
    enlace.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h2>Referidos</h2>
          <p className="muted">Se anota el correo. No se envía la invitación y no se paga el 25%.</p>
        </div>
      </header>
      <section className="dash-top">
        <article className="panel metric"><h2>Cupones enviados</h2><strong>{lista.length}</strong><small>Total de referidos</small></article>
        <article className="panel metric"><h2>Abiertos, no pagados</h2><strong>0</strong><small>Pendientes de pago</small></article>
        <article className="panel metric"><h2>Cupones pagados</h2><strong>0</strong><small>Compradores activos</small></article>
        <article className="panel metric"><h2>25% ganancias</h2><strong>$0.00</strong><small>$0.00 compras + $0.00 upgrades</small></article>
      </section>
      <section className="panel stack">
        <h2>Cupones enviados y estado de pagos</h2>
        {lista.length === 0 ? <p>No tienes cupones enviados aún.</p> : (
          <div className="stack tight">
            {lista.map((item) => (
              <p key={item.id}>{item.correo}</p>
            ))}
          </div>
        )}
        <form
          className="stack"
          onSubmit={async (event) => {
            event.preventDefault();
            const limpio = correo.trim();
            if (!limpio || !user) return;
            const { error } = await supabase.from("referidos").insert({ user_id: user.id, correo: limpio });
            if (error) {
              setAviso(error.code === "23505" ? "Ese correo ya está anotado." : "No se pudo anotar el referido.");
              return;
            }
            setCorreo("");
            setAviso("Quedó anotado. No se envió la invitación.");
            cargar();
          }}
        >
          <label className="field">
            Correo
            <input type="email" value={correo} onChange={(event) => setCorreo(event.target.value)} placeholder="correo@ejemplo.com" required />
          </label>
          <button className="btn primary" type="submit">Invitar contactos</button>
        </form>
        <div className="stack">
          <button type="button" className="btn line" onClick={exportar}>Exportar a Excel</button>
          <button type="button" className="btn line" onClick={() => { setAviso(""); cargar(); }}>Actualizar datos</button>
        </div>
        {aviso && <p className="muted">{aviso}</p>}
      </section>
    </>
  );
}

export function DatosCampanas() {
  const { campaignsFor, user } = useStore();
  const campaigns = campaignsFor(user);
  const [tipo, setTipo] = useState("video");
  const video = campaigns.filter((item) => item.tipo !== "audiencia");
  const lanzamiento = campaigns.filter((item) => item.tipo === "audiencia");
  const lista = tipo === "video" ? video : lanzamiento;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Datos campañas</h1>
          <p className="muted">Elige una campaña. La editas en el chat.</p>
        </div>
      </header>
      <div className="type-switch">
        <button type="button" className={tipo === "video" ? "on" : ""} onClick={() => setTipo("video")}>
          Campañas de video ({video.length})
        </button>
        <button type="button" className={tipo === "audiencia" ? "on" : ""} onClick={() => setTipo("audiencia")}>
          Campañas de lanzamiento ({lanzamiento.length})
        </button>
      </div>
      {lista.length === 0 ? (
        <section className="panel">
          <p>{tipo === "video" ? "No tienes campañas de video registradas." : "No tienes campañas de lanzamiento registradas."}</p>
        </section>
      ) : (
        <section className="sheet">
          {lista.map((item) => (
            <Link key={item.id} to={`/app/chat?campana=${item.id}`} className="sheet-row">
              <strong>{item.nombre}</strong>
              <span>{item.estado}</span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}

function Codigos({ campo, titulo, ayuda, vacio, boton }) {
  const { campaignsFor, user, saveCampaign } = useStore();
  const campaigns = campaignsFor(user);
  const [buscar, setBuscar] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [campanaId, setCampanaId] = useState("");
  const [valor, setValor] = useState("");
  const [aviso, setAviso] = useState("");
  const lista = campaigns.filter((item) => {
    const texto = `${item.nombre} ${item[campo] || ""}`.toLowerCase();
    return texto.includes(buscar.trim().toLowerCase());
  });

  const guardar = async (event) => {
    event.preventDefault();
    const campana = campaigns.find((item) => item.id === campanaId);
    if (!campana) return;
    const result = await saveCampaign({ ...campana, [campo]: valor.trim() });
    setAviso(result.ok ? "Guardado en la campaña." : "No se pudo guardar.");
  };

  return (
    <section className="panel stack">
      <p className="muted">{ayuda}</p>
      <div className="panel-head">
          <button type="button" className="btn primary slim" onClick={() => setAbierto((prev) => !prev)}>{boton}</button>
          <label className="search">
            <input value={buscar} onChange={(event) => setBuscar(event.target.value)} placeholder="Buscar" />
          </label>
        </div>
        {abierto && (
          <form className="settings-grid" onSubmit={guardar}>
            <label className="field">
              Campaña
              <select value={campanaId} onChange={(event) => {
                const next = event.target.value;
                setCampanaId(next);
                const campana = campaigns.find((item) => item.id === next);
                setValor(campana?.[campo] || "");
              }} required>
                <option value="">Elegir</option>
                {campaigns.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Código
              <input value={valor} onChange={(event) => setValor(event.target.value)} />
            </label>
            <button className="btn primary" type="submit">Guardar</button>
          </form>
        )}
        {aviso && <p className="muted">{aviso}</p>}
        {lista.filter((item) => item[campo]).length === 0 ? (
          <p>{vacio}</p>
        ) : (
          <div className="sheet">
            {lista.filter((item) => item[campo]).map((item) => (
              <div key={item.id} className="sheet-row">
                <strong>{item.nombre}</strong>
                <span>{item[campo]}</span>
              </div>
            ))}
          </div>
        )}
      </section>
  );
}

const CODIGOS = [
  ["pixel", "Pixels", "El identificador o el script se coloca en el head de esa landing.", "No hay pixels", "Añadir pixel"],
  ["brevo", "Brevo", "La clave o el script se coloca en el head de esa landing. Desde aquí no se envía correo.", "No hay códigos", "Añadir código"],
];

export function Seguimiento() {
  const [tab, setTab] = useState("pixel");
  const actual = CODIGOS.find((item) => item[0] === tab) || CODIGOS[0];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Pixels y Brevo</h1>
          <p className="muted">Los códigos van en la misma pantalla. No envían correo ni cobran.</p>
        </div>
      </header>
      <div className="type-switch">
        {CODIGOS.map(([id, nombre]) => (
          <button key={id} type="button" className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            {nombre}
          </button>
        ))}
      </div>
      <Codigos key={actual[0]} campo={actual[0]} titulo={actual[1]} ayuda={actual[2]} vacio={actual[3]} boton={actual[4]} />
    </div>
  );
}

function AvisoForm({ titulo, texto, boton, resultado }) {
  const [aviso, setAviso] = useState("");
  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{titulo}</h1>
          <p className="muted">{texto}</p>
        </div>
      </header>
      <form
        className="panel stack"
        onSubmit={(event) => {
          event.preventDefault();
          setAviso(resultado);
        }}
      >
        <label className="field">
          Nombre
          <input />
        </label>
        <label className="field">
          Correo
          <input type="email" />
        </label>
        <label className="field">
          Mensaje
          <textarea rows={4} />
        </label>
        <button className="btn primary" type="submit">{boton}</button>
        {aviso && <p className="muted">{aviso}</p>}
      </form>
    </div>
  );
}

export function Contacto() {
  return (
    <AvisoForm
      titulo="Contáctanos"
      texto="El mensaje se queda en esta pantalla. No se envía."
      boton="Enviar"
      resultado="No se envió el mensaje."
    />
  );
}

export function Recomienda() {
  return (
    <AvisoForm
      titulo="Recomienda un amigo"
      texto="La invitación no sale de esta pantalla."
      boton="Invitar"
      resultado="No se envió la invitación."
    />
  );
}

export function Comentarios() {
  const { user } = useStore();
  const [filas, setFilas] = useState([]);
  const cargar = async () => {
    const { data } = await supabase.from("comentarios").select("*").order("created_at", { ascending: false });
    setFilas(data || []);
  };
  useEffect(() => {
    cargar();
  }, []);
  if (user.rol !== "admin") return <Navigate to="/app" replace />;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Comentarios</h1>
          <p className="muted">Los comentarios de las lecciones.</p>
        </div>
      </header>
      {filas.length === 0 ? (
        <section className="panel"><h2>No hay comentarios</h2></section>
      ) : (
        <section className="stack">
          {filas.map((item) => (
            <article className="panel stack" key={item.id}>
              <p>{item.texto}</p>
              <span className="muted">{item.estado === "visible" ? "Visible" : "Oculto"}</span>
              <button
                type="button"
                className="btn line"
                onClick={async () => {
                  await supabase.from("comentarios").update({ estado: item.estado === "visible" ? "oculto" : "visible" }).eq("id", item.id);
                  cargar();
                }}
              >
                {item.estado === "visible" ? "Ocultar" : "Mostrar"}
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
