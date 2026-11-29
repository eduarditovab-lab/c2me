import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Icon } from "../icons";
import { useStore } from "../store";
import { embedDe } from "../lib/video";

const PLANES = [
  { id: "basico", label: "Basic", detalle: "Lo primero: armar tu sitio y atender a tus contactos." },
  { id: "pro", label: "Pro", detalle: "Seguimiento, cierre y campañas que se repiten.", abre: "Pro o Premium" },
  { id: "premium", label: "Premium", detalle: "Todo lo anterior y las clases avanzadas.", abre: "Premium" },
];

function nivel(user) {
  if (user?.rol === "admin") return 3;
  const nombre = user?.membresia || "";
  if (/premium/i.test(nombre)) return 3;
  if (/pro/i.test(nombre)) return 2;
  return 1;
}

function pide(plan) {
  if (plan === "premium") return 3;
  if (plan === "pro") return 2;
  return 1;
}

export default function Academy() {
  const { user } = useStore();
  const admin = user.rol === "admin";
  const [cursos, setCursos] = useState([]);
  const [modulos, setModulos] = useState([]);
  const [lecciones, setLecciones] = useState([]);
  const [comentarios, setComentarios] = useState([]);
  const [cursoId, setCursoId] = useState("");
  const [leccionId, setLeccionId] = useState("");
  const [error, setError] = useState("");
  const [cursoForm, setCursoForm] = useState({ nombre: "", descripcion: "", categoria: "Academia", plan: "basico" });
  const [leccionForm, setLeccionForm] = useState({
    cursoId: "",
    modulo: "",
    nombre: "",
    descripcion: "",
    videoUrl: "",
    duracion: "",
  });
  const [sala, setSala] = useState("");
  const [nota, setNota] = useState("");

  const cargar = async () => {
    const [cursosRes, modulosRes, leccionesRes, comentariosRes] = await Promise.all([
      supabase.from("cursos").select("*").order("created_at"),
      supabase.from("modulos").select("*").order("orden"),
      supabase.from("lecciones").select("*").order("created_at"),
      supabase.from("comentarios").select("*").order("created_at"),
    ]);
    setCursos(cursosRes.data || []);
    setModulos(modulosRes.data || []);
    setLecciones(leccionesRes.data || []);
    setComentarios(comentariosRes.data || []);
  };

  useEffect(() => {
    cargar();
  }, []);

  const crearCurso = async (event) => {
    event.preventDefault();
    setError("");
    const { error: fallo } = await supabase.from("cursos").insert({
      nombre: cursoForm.nombre.trim(),
      descripcion: cursoForm.descripcion.trim(),
      categoria: cursoForm.categoria.trim() || "Academia",
      plan: cursoForm.plan,
    });
    if (fallo) {
      setError("No se pudo crear el curso.");
      return;
    }
    setCursoForm({ nombre: "", descripcion: "", categoria: "Academia", plan: "basico" });
    cargar();
  };

  const crearLeccion = async (event) => {
    event.preventDefault();
    setError("");
    if (!leccionForm.cursoId || !leccionForm.nombre.trim()) {
      setError("Elige el curso y ponle nombre a la lección.");
      return;
    }
    const nombreModulo = leccionForm.modulo.trim() || "Módulo";
    let modulo = modulos.find((item) => item.curso_id === leccionForm.cursoId && item.nombre === nombreModulo);
    if (!modulo) {
      const { data, error: fallo } = await supabase
        .from("modulos")
        .insert({
          curso_id: leccionForm.cursoId,
          nombre: nombreModulo,
          orden: modulos.filter((item) => item.curso_id === leccionForm.cursoId).length + 1,
        })
        .select("*")
        .single();
      if (fallo) {
        setError("No se pudo crear el módulo.");
        return;
      }
      modulo = data;
    }
    const { error: fallo } = await supabase.from("lecciones").insert({
      modulo_id: modulo.id,
      nombre: leccionForm.nombre.trim(),
      descripcion: leccionForm.descripcion.trim(),
      video_url: leccionForm.videoUrl.trim(),
      duracion: leccionForm.duracion.trim(),
    });
    if (fallo) {
      setError("No se pudo crear la lección.");
      return;
    }
    setLeccionForm({ cursoId: leccionForm.cursoId, modulo: nombreModulo, nombre: "", descripcion: "", videoUrl: "", duracion: "" });
    cargar();
  };

  const borrarCurso = async (id) => {
    await supabase.from("cursos").delete().eq("id", id);
    if (cursoId === id) {
      setCursoId("");
      setLeccionId("");
    }
    cargar();
  };

  const publicarNota = async (event) => {
    event.preventDefault();
    if (!leccionId || !nota.trim()) return;
    const { error: fallo } = await supabase.from("comentarios").insert({
      leccion_id: leccionId,
      user_id: user.id,
      texto: nota.trim(),
    });
    if (fallo) {
      setError("No se pudo publicar el comentario.");
      return;
    }
    setNota("");
    cargar();
  };

  const curso = cursos.find((item) => item.id === cursoId);
  const abierto = curso && (admin || nivel(user) >= pide(curso.plan));
  const mods = modulos.filter((item) => item.curso_id === cursoId);
  const leccion = lecciones.find((item) => item.id === leccionId);
  const notas = comentarios.filter((item) => item.leccion_id === leccionId);
  const video = embedDe(leccion?.video_url);
  const lista = sala ? cursos.filter((item) => pide(item.plan) <= pide(sala)) : cursos;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Educación</h1>
          <p className="muted">Elige Basic, Pro o Premium. El video es un enlace de YouTube o Vimeo.</p>
        </div>
      </header>

      <section className="plan-grid">
        {PLANES.map((plan) => {
          const abierto = admin || nivel(user) >= pide(plan.id);
          return (
            <article key={plan.id} className={["plan", sala === plan.id && "on", !abierto && "locked"].filter(Boolean).join(" ")}>
              <h3>
                {!abierto && <Icon name="lock" size={16} />}
                {plan.label}
              </h3>
              <p>{plan.detalle}</p>
              {abierto ? (
                <button type="button" className="btn primary" onClick={() => setSala(sala === plan.id ? "" : plan.id)}>
                  {sala === plan.id ? "Ver todo" : "Acceder"}
                </button>
              ) : (
                <>
                  <span>Se abre con el plan {plan.abre}.</span>
                  <Link to="/app/suscripciones" className="btn line slim">Ver planes</Link>
                </>
              )}
            </article>
          );
        })}
      </section>

      {admin && (
        <section className="panel stack" id="nuevo-curso">
          <h2>Nuevo curso</h2>
          <form className="settings-grid" onSubmit={crearCurso}>
            <label className="field">
              Nombre
              <input value={cursoForm.nombre} onChange={(event) => setCursoForm({ ...cursoForm, nombre: event.target.value })} required />
            </label>
            <label className="field">
              Categoría
              <input value={cursoForm.categoria} onChange={(event) => setCursoForm({ ...cursoForm, categoria: event.target.value })} />
            </label>
            <label className="field wide">
              Descripción
              <textarea rows={3} value={cursoForm.descripcion} onChange={(event) => setCursoForm({ ...cursoForm, descripcion: event.target.value })} />
            </label>
            <label className="field">
              Quién lo ve
              <select value={cursoForm.plan} onChange={(event) => setCursoForm({ ...cursoForm, plan: event.target.value })}>
                {PLANES.map((plan) => (
                  <option key={plan.id} value={plan.id}>{plan.label}</option>
                ))}
              </select>
            </label>
            <button className="btn primary" type="submit">Crear curso</button>
          </form>
        </section>
      )}

      {admin && cursos.length > 0 && (
        <section className="panel stack">
          <h2>Nueva lección</h2>
          <form className="settings-grid" onSubmit={crearLeccion}>
            <label className="field">
              Curso
              <select value={leccionForm.cursoId} onChange={(event) => setLeccionForm({ ...leccionForm, cursoId: event.target.value })} required>
                <option value="">Elegir</option>
                {cursos.map((item) => (
                  <option key={item.id} value={item.id}>{item.nombre}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Módulo
              <input value={leccionForm.modulo} onChange={(event) => setLeccionForm({ ...leccionForm, modulo: event.target.value })} placeholder="Módulo 1" />
            </label>
            <label className="field">
              Lección
              <input value={leccionForm.nombre} onChange={(event) => setLeccionForm({ ...leccionForm, nombre: event.target.value })} required />
            </label>
            <label className="field">
              Duración
              <input value={leccionForm.duracion} onChange={(event) => setLeccionForm({ ...leccionForm, duracion: event.target.value })} placeholder="12 min" />
            </label>
            <label className="field wide">
              Video
              <input value={leccionForm.videoUrl} onChange={(event) => setLeccionForm({ ...leccionForm, videoUrl: event.target.value })} placeholder="https://www.youtube.com/watch?v=" />
            </label>
            <label className="field wide">
              Descripción
              <textarea rows={2} value={leccionForm.descripcion} onChange={(event) => setLeccionForm({ ...leccionForm, descripcion: event.target.value })} />
            </label>
            <button className="btn primary" type="submit">Guardar lección</button>
          </form>
        </section>
      )}

      {error && <p className="form-error">{error}</p>}

      {lista.length === 0 ? (
        <section className="panel blank">
          <h2>Todavía no hay cursos</h2>
          <p className="muted">Cuando se publique uno, aparece aquí según el plan.</p>
          {admin && (
            <button
              type="button"
              className="btn primary slim"
              onClick={() => document.getElementById("nuevo-curso")?.scrollIntoView({ behavior: "smooth" })}
            >
              Crear curso
            </button>
          )}
        </section>
      ) : (
        <section className="sheet">
          {lista.map((item) => {
            const puede = admin || nivel(user) >= pide(item.plan);
            return (
              <div className="sheet-row course-row" key={item.id}>
                <button
                  type="button"
                  className="btn line"
                  disabled={!puede}
                  onClick={() => {
                    setCursoId(item.id);
                    setLeccionId("");
                  }}
                >
                  {item.nombre}
                </button>
                <span>{puede ? item.categoria || "Academia" : "No disponible en tu plan"}</span>
                {admin && (
                  <button type="button" className="btn line slim" onClick={() => borrarCurso(item.id)}>
                    Eliminar
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}

      {curso && abierto && (
        <section className="panel stack">
          <h2>{curso.nombre}</h2>
          {curso.descripcion && <p className="muted">{curso.descripcion}</p>}
          {mods.length === 0 && <p className="muted">Este curso todavía no tiene lecciones.</p>}
          {mods.map((modulo) => (
            <div className="stack tight" key={modulo.id}>
              <strong>{modulo.nombre}</strong>
              {lecciones
                .filter((item) => item.modulo_id === modulo.id)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={item.id === leccionId ? "btn primary" : "btn line"}
                    onClick={() => setLeccionId(item.id)}
                  >
                    {item.nombre}
                    {item.duracion ? ` · ${item.duracion}` : ""}
                  </button>
                ))}
            </div>
          ))}
        </section>
      )}

      {leccion && abierto && (
        <section className="panel stack">
          <h2>{leccion.nombre}</h2>
          {leccion.descripcion && <p>{leccion.descripcion}</p>}
          {video ? (
            <iframe className="home-video" src={video} title={leccion.nombre} allowFullScreen />
          ) : (
            leccion.video_url && <p className="muted">El enlace del video no es de YouTube ni de Vimeo.</p>
          )}
          <div className="stack tight">
            {notas.map((item) => (
              <p key={item.id}>
                {item.texto}
                {admin && (
                  <button
                    type="button"
                    className="btn line slim"
                    onClick={async () => {
                      await supabase.from("comentarios").update({ estado: item.estado === "visible" ? "oculto" : "visible" }).eq("id", item.id);
                      cargar();
                    }}
                  >
                    {item.estado === "visible" ? "Ocultar" : "Mostrar"}
                  </button>
                )}
              </p>
            ))}
          </div>
          <form className="stack" onSubmit={publicarNota}>
            <label className="field">
              Comentario
              <textarea rows={3} value={nota} onChange={(event) => setNota(event.target.value)} />
            </label>
            <button className="btn line" type="submit">Publicar</button>
          </form>
        </section>
      )}
    </div>
  );
}
