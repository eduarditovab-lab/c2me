import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useStore } from "../store";

const MAX_PREGUNTAS = 10;

function nuevaPregunta() {
  return { id: `p${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, texto: "", tipo: "texto", opciones: "" };
}

export function Encuestas() {
  const { campaignsFor, user, saveCampaign, db } = useStore();
  const campaigns = campaignsFor(user);
  const editables = campaigns.filter((item) => user.rol === "admin" || item.userId === user.id);
  const [id, setId] = useState(editables[0]?.id || "");
  const [preguntas, setPreguntas] = useState(() => editables[0]?.encuesta || []);
  const [aviso, setAviso] = useState("");
  const [guardando, setGuardando] = useState(false);
  const campana = editables.find((item) => item.id === id);
  const respondidas = db.leads.filter((lead) => lead.campaignId === id && Object.keys(lead.respuestas || {}).length > 0).length;

  const elegir = (valor) => {
    setId(valor);
    setPreguntas(editables.find((item) => item.id === valor)?.encuesta || []);
    setAviso("");
  };

  const cambiar = (indice, campo, valor) => {
    setAviso("");
    setPreguntas((prev) => prev.map((item, i) => (i === indice ? { ...item, [campo]: valor } : item)));
  };

  const mover = (indice, paso) => {
    setPreguntas((prev) => {
      const destino = indice + paso;
      if (destino < 0 || destino >= prev.length) return prev;
      const copia = [...prev];
      [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
      return copia;
    });
  };

  const guardar = async (event) => {
    event.preventDefault();
    if (!campana) return;
    const limpias = preguntas
      .map((item) => ({ ...item, texto: item.texto.trim(), opciones: item.tipo === "opciones" ? item.opciones.trim() : "" }))
      .filter((item) => item.texto);
    const sinOpciones = limpias.find((item) => item.tipo === "opciones" && item.opciones.split(",").filter((op) => op.trim()).length < 2);
    if (sinOpciones) {
      setAviso(`«${sinOpciones.texto}» necesita al menos dos opciones, separadas por coma.`);
      return;
    }
    setGuardando(true);
    const result = await saveCampaign({ ...campana, encuesta: limpias });
    setGuardando(false);
    if (!result.ok) {
      setAviso("No se pudo guardar la encuesta.");
      return;
    }
    setPreguntas(limpias);
    setAviso(limpias.length ? "Guardada. Ya sale en el formulario de la página pública." : "Guardada sin preguntas. La página pública no muestra encuesta.");
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Encuestas</h1>
          <p className="muted">Las preguntas salen en el formulario de la página pública. Las respuestas llegan con cada contacto.</p>
        </div>
      </header>
      {editables.length === 0 ? (
        <section className="panel blank">
          <h2>Todavía no hay campañas</h2>
          <p className="muted">La encuesta va dentro de una campaña. Crea una primero.</p>
          <Link to="/app/campanas/nueva" className="btn primary slim">Nueva campaña</Link>
        </section>
      ) : (
        <div className="survey-layout">
        <form className="panel stack" onSubmit={guardar}>
          <label className="field">
            Campaña de la encuesta
            <select value={id} onChange={(event) => elegir(event.target.value)}>
              {editables.map((item) => (
                <option key={item.id} value={item.id}>{item.nombre}</option>
              ))}
            </select>
          </label>
          {campana && (
            <p className="muted">
              {preguntas.length} de {MAX_PREGUNTAS} preguntas. {respondidas} {respondidas === 1 ? "contacto respondió" : "contactos respondieron"}.
            </p>
          )}

          {preguntas.length === 0 && <p className="muted">Esta campaña no tiene preguntas.</p>}

          {preguntas.map((pregunta, indice) => (
            <div className="survey-q" key={pregunta.id}>
              <div className="survey-q-head">
                <strong>Pregunta {indice + 1}</strong>
                <div className="survey-q-tools">
                  <button type="button" className="btn ghost slim" onClick={() => mover(indice, -1)} disabled={indice === 0} aria-label="Subir">↑</button>
                  <button type="button" className="btn ghost slim" onClick={() => mover(indice, 1)} disabled={indice === preguntas.length - 1} aria-label="Bajar">↓</button>
                  <button type="button" className="btn ghost slim" onClick={() => setPreguntas((prev) => prev.filter((_, i) => i !== indice))}>Quitar</button>
                </div>
              </div>
              <label className="field">
                Texto
                <input value={pregunta.texto} onChange={(event) => cambiar(indice, "texto", event.target.value)} placeholder="¿Qué te interesa más?" maxLength={200} />
              </label>
              <label className="field">
                Respuesta
                <select value={pregunta.tipo} onChange={(event) => cambiar(indice, "tipo", event.target.value)}>
                  <option value="texto">Texto libre</option>
                  <option value="sino">Sí o no</option>
                  <option value="opciones">Elegir una opción</option>
                </select>
              </label>
              {pregunta.tipo === "opciones" && (
                <label className="field">
                  Opciones, separadas por coma
                  <input value={pregunta.opciones} onChange={(event) => cambiar(indice, "opciones", event.target.value)} placeholder="Productos, Negocio, Las dos" />
                </label>
              )}
            </div>
          ))}

          <div className="toolbar">
            <button
              type="button"
              className="btn line"
              disabled={preguntas.length >= MAX_PREGUNTAS}
              onClick={() => { setAviso(""); setPreguntas((prev) => [...prev, nuevaPregunta()]); }}
            >
              Agregar pregunta
            </button>
            <button className="btn primary" type="submit" disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar encuesta"}
            </button>
          </div>
          {aviso && <p className="muted">{aviso}</p>}
        </form>

        <aside className="panel stack survey-preview" aria-label="Vista previa del formulario">
          <div className="panel-head">
            <h2>Así lo ve el cliente</h2>
            <span className="muted">Vista previa</span>
          </div>
          <label className="field">
            <span>Nombre</span>
            <input disabled placeholder="El visitante escribe aquí" />
          </label>
          <label className="field">
            <span>Correo</span>
            <input disabled placeholder="correo@ejemplo.com" />
          </label>
          <label className="field">
            <span>Teléfono</span>
            <input disabled placeholder="+506 ..." />
          </label>
          {preguntas.filter((item) => item.texto.trim()).map((pregunta) => {
            const opciones = pregunta.tipo === "sino"
              ? ["Sí", "No"]
              : String(pregunta.opciones || "").split(",").map((item) => item.trim()).filter(Boolean);
            if (pregunta.tipo === "texto") {
              return (
                <label className="field" key={pregunta.id}>
                  <span>{pregunta.texto}</span>
                  <input disabled />
                </label>
              );
            }
            return (
              <div className="field survey-choice" key={pregunta.id}>
                <span>{pregunta.texto}</span>
                <div className="survey-options">
                  {opciones.length === 0 && <span className="muted">Escribe las opciones.</span>}
                  {opciones.map((opcion) => <label key={opcion}>{opcion}</label>)}
                </div>
              </div>
            );
          })}
          <button className="btn primary" type="button" disabled>{campana?.landing?.cta || "Quiero que me contacten"}</button>
        </aside>
        </div>
      )}
    </div>
  );
}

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
          <p className="muted">Seleccione una campaña para editar.</p>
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
            <Link key={item.id} to={`/app/campanas/${item.id}`} className="sheet-row">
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
  ["pixel", "Pixels", "Solo puede haber un pixel por campaña. Si hay dos, cuenta el primero.", "No hay pixels", "Añadir pixel"],
  ["clarity", "Clarity", "Solo puede haber un código Clarity por campaña.", "No hay códigos", "Añadir código"],
  ["brevo", "Brevo", "El código se guarda en la campaña. Desde aquí no se envía correo.", "No hay códigos", "Añadir código"],
];

export function Seguimiento() {
  const [tab, setTab] = useState("pixel");
  const actual = CODIGOS.find((item) => item[0] === tab) || CODIGOS[0];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Pixels, Clarity y Brevo</h1>
          <p className="muted">Los tres códigos van en la misma pantalla. No envían correo ni cobran.</p>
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
