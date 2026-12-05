import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { Icon } from "../icons";
import { useStore } from "../store";
import { embedDe, enlaceDe, estaPausada, conPausa } from "../lib/video";
import { subirVideo } from "../lib/medios";

const PLANES = [
  { id: "basico", label: "Basic", detalle: "Lo primero: armar tu campaña y atender a tus contactos." },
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

function Reproductor({ url, titulo, admin }) {
  const embed = embedDe(url);
  const directo = enlaceDe(url);
  if (!admin && estaPausada(url)) return <div className="clase-vacio">Este video está en pausa.</div>;
  if (embed) return <iframe className="clase-frame" src={embed} title={titulo} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />;
  if (directo) return <video className="clase-frame" src={directo} controls />;
  return <div className="clase-vacio">Pega un enlace de YouTube o Vimeo.</div>;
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
  const [videoArchivo, setVideoArchivo] = useState(null);
  const [menu, setMenu] = useState("");
  const [editando, setEditando] = useState(null);
  const [nueva, setNueva] = useState(false);
  const [creando, setCreando] = useState(false);
  const [editandoCurso, setEditandoCurso] = useState(null);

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
    setCreando(false);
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
    let videoUrl = leccionForm.videoUrl.trim();
    if (videoArchivo) {
      const subida = await subirVideo(user.id, videoArchivo);
      if (!subida.ok) {
        setError(subida.error || "No se pudo subir el video.");
        return;
      }
      videoUrl = subida.url;
    }
    const { error: fallo } = await supabase.from("lecciones").insert({
      modulo_id: modulo.id,
      nombre: leccionForm.nombre.trim(),
      descripcion: leccionForm.descripcion.trim(),
      video_url: videoUrl,
      duracion: leccionForm.duracion.trim(),
    });
    if (fallo) {
      setError("No se pudo crear la lección.");
      return;
    }
    setLeccionForm({ cursoId: leccionForm.cursoId, modulo: nombreModulo, nombre: "", descripcion: "", videoUrl: "", duracion: "" });
    setVideoArchivo(null);
    cargar();
  };

  const leccionesDe = (cursoItemId) => lecciones.filter((clase) => modulos.some((modulo) => modulo.curso_id === cursoItemId && modulo.id === clase.modulo_id));

  const abrirEdicion = (item) => {
    const clase = leccionesDe(item.id)[0];
    setMenu("");
    setVideoArchivo(null);
    setError("");
    setEditandoCurso({
      id: item.id,
      nombre: item.nombre,
      descripcion: item.descripcion || "",
      categoria: item.categoria || "Academia",
      plan: item.plan || "basico",
      leccionId: clase?.id || "",
      videoUrl: enlaceDe(clase?.video_url),
      duracion: clase?.duracion || "",
      pausada: estaPausada(clase?.video_url),
    });
  };

  const guardarCurso = async (event) => {
    event.preventDefault();
    if (!editandoCurso) return;
    setError("");
    let videoUrl = editandoCurso.videoUrl.trim();
    if (videoArchivo) {
      const subida = await subirVideo(user.id, videoArchivo);
      if (!subida.ok) {
        setError(subida.error || "No se pudo subir el video.");
        return;
      }
      videoUrl = subida.url;
    }
    const { error: falloCurso } = await supabase
      .from("cursos")
      .update({
        nombre: editandoCurso.nombre.trim(),
        descripcion: editandoCurso.descripcion.trim(),
        categoria: editandoCurso.categoria.trim() || "Academia",
        plan: editandoCurso.plan,
      })
      .eq("id", editandoCurso.id);
    if (falloCurso) {
      setError("No se pudo guardar el curso.");
      return;
    }
    const videoGuardado = conPausa(videoUrl, editandoCurso.pausada);
    if (editandoCurso.leccionId) {
      const { error: falloClase } = await supabase
        .from("lecciones")
        .update({
          nombre: editandoCurso.nombre.trim(),
          descripcion: editandoCurso.descripcion.trim(),
          duracion: editandoCurso.duracion.trim(),
          video_url: videoGuardado,
        })
        .eq("id", editandoCurso.leccionId);
      if (falloClase) {
        setError("No se pudo guardar el video.");
        return;
      }
    } else if (videoUrl) {
      const { data: modulo, error: falloModulo } = await supabase
        .from("modulos")
        .insert({ curso_id: editandoCurso.id, nombre: "Módulo", orden: 1 })
        .select("*")
        .single();
      if (falloModulo) {
        setError("No se pudo crear el módulo.");
        return;
      }
      const { error: falloClase } = await supabase.from("lecciones").insert({
        modulo_id: modulo.id,
        nombre: editandoCurso.nombre.trim(),
        descripcion: editandoCurso.descripcion.trim(),
        video_url: videoGuardado,
        duracion: editandoCurso.duracion.trim(),
      });
      if (falloClase) {
        setError("No se pudo guardar el video.");
        return;
      }
    }
    setEditandoCurso(null);
    setVideoArchivo(null);
    cargar();
  };

  const pausarCurso = async (item) => {
    setMenu("");
    const clases = leccionesDe(item.id);
    if (!clases.length) return;
    const pausar = !clases.every((clase) => estaPausada(clase.video_url));
    const resultados = await Promise.all(
      clases.map((clase) => supabase.from("lecciones").update({ video_url: conPausa(clase.video_url, pausar) }).eq("id", clase.id)),
    );
    if (resultados.some((resultado) => resultado.error)) setError("No se pudo cambiar el estado del video.");
    else cargar();
  };

  const borrarCurso = async (id) => {
    if (!window.confirm("¿Eliminar este curso y sus lecciones?")) return;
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

  const pausarLeccion = async (item) => {
    setMenu("");
    const { error: fallo } = await supabase
      .from("lecciones")
      .update({ video_url: conPausa(item.video_url, !estaPausada(item.video_url)) })
      .eq("id", item.id);
    if (fallo) setError("No se pudo cambiar el estado del video.");
    else cargar();
  };

  const borrarLeccion = async (item) => {
    if (!window.confirm(`¿Eliminar «${item.nombre}»?`)) return;
    setMenu("");
    await supabase.from("lecciones").delete().eq("id", item.id);
    if (leccionId === item.id) setLeccionId("");
    cargar();
  };

  const guardarEdicion = async (event) => {
    event.preventDefault();
    if (!editando) return;
    setError("");
    let videoUrl = editando.videoUrl.trim();
    if (videoArchivo) {
      const subida = await subirVideo(user.id, videoArchivo);
      if (!subida.ok) {
        setError(subida.error || "No se pudo subir el video.");
        return;
      }
      videoUrl = subida.url;
    }
    const { error: fallo } = await supabase
      .from("lecciones")
      .update({
        nombre: editando.nombre.trim(),
        descripcion: editando.descripcion.trim(),
        duracion: editando.duracion.trim(),
        video_url: conPausa(videoUrl, editando.pausada),
      })
      .eq("id", editando.id);
    if (fallo) {
      setError("No se pudo guardar la lección.");
      return;
    }
    setEditando(null);
    setVideoArchivo(null);
    cargar();
  };

  const curso = cursos.find((item) => item.id === cursoId);
  const abierto = curso && (admin || nivel(user) >= pide(curso.plan));
  const mods = modulos.filter((item) => item.curso_id === cursoId);
  const leccion = lecciones.find((item) => item.id === leccionId);
  const notas = comentarios.filter((item) => item.leccion_id === leccionId);
  const lista = sala ? cursos.filter((item) => item.plan === sala) : cursos;
  const planActivo = PLANES.find((plan) => plan.id === sala);
  const leccionesDelCurso = lecciones.filter((item) => mods.some((modulo) => modulo.id === item.modulo_id));
  const visibles = leccionesDelCurso.filter((item) => admin || !estaPausada(item.video_url));

  useEffect(() => {
    if (!cursoId || leccionesDelCurso.some((item) => item.id === leccionId)) return;
    setLeccionId(visibles[0]?.id || "");
  }, [cursoId, leccionId, lecciones, modulos]);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Educación</h1>
          <p className="muted">Filtra por plan. El video puede ser un archivo o un enlace de YouTube o Vimeo.</p>
        </div>
        {admin && (
          <button type="button" className="btn primary" onClick={() => { setError(""); setCreando(true); }}>
            Crear curso
          </button>
        )}
      </header>

      {admin && creando && (
        <div className="cuenta-velo" onMouseDown={(event) => { if (event.target === event.currentTarget) setCreando(false); }}>
          <form className="curso-dialog" role="dialog" aria-label="Crear curso" onSubmit={crearCurso}>
            <div className="curso-dialog-head">
              <h2>Nuevo curso</h2>
              <button type="button" className="clase-gear" aria-label="Cerrar" onClick={() => setCreando(false)}>×</button>
            </div>
            <label className="field">
              Nombre
              <input value={cursoForm.nombre} onChange={(event) => setCursoForm({ ...cursoForm, nombre: event.target.value })} required />
            </label>
            <label className="field">
              Categoría
              <input value={cursoForm.categoria} onChange={(event) => setCursoForm({ ...cursoForm, categoria: event.target.value })} />
            </label>
            <label className="field">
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
            {error && <p className="form-error">{error}</p>}
            <div className="actions">
              <button className="btn line" type="button" onClick={() => setCreando(false)}>Cancelar</button>
              <button className="btn primary" type="submit">Crear curso</button>
            </div>
          </form>
        </div>
      )}

      {admin && editandoCurso && (
        <div className="cuenta-velo" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditandoCurso(null); }}>
          <form className="curso-dialog" role="dialog" aria-label="Editar curso" onSubmit={guardarCurso}>
            <div className="curso-dialog-head">
              <h2>Editar curso</h2>
              <button type="button" className="clase-gear" aria-label="Cerrar" onClick={() => setEditandoCurso(null)}>×</button>
            </div>
            <label className="field">
              Nombre
              <input value={editandoCurso.nombre} onChange={(event) => setEditandoCurso({ ...editandoCurso, nombre: event.target.value })} required />
            </label>
            <label className="field">
              Quién lo ve
              <select value={editandoCurso.plan} onChange={(event) => setEditandoCurso({ ...editandoCurso, plan: event.target.value })}>
                {PLANES.map((plan) => (
                  <option key={plan.id} value={plan.id}>{plan.label}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Enlace del video
              <input value={editandoCurso.videoUrl} onChange={(event) => setEditandoCurso({ ...editandoCurso, videoUrl: event.target.value })} placeholder="https://www.youtube.com/watch?v=" />
            </label>
            {embedDe(editandoCurso.videoUrl) && (
              <iframe className="clase-frame" src={embedDe(editandoCurso.videoUrl)} title="Vista del video" allowFullScreen />
            )}
            <label className="field">
              O sube el archivo
              <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => setVideoArchivo(event.target.files?.[0] || null)} />
            </label>
            <label className="field">
              Duración
              <input value={editandoCurso.duracion} onChange={(event) => setEditandoCurso({ ...editandoCurso, duracion: event.target.value })} placeholder="12 min" />
            </label>
            <label className="field">
              Descripción
              <textarea rows={3} value={editandoCurso.descripcion} onChange={(event) => setEditandoCurso({ ...editandoCurso, descripcion: event.target.value })} />
            </label>
            {error && <p className="form-error">{error}</p>}
            <div className="actions">
              <button className="btn line" type="button" onClick={() => setEditandoCurso(null)}>Cancelar</button>
              <button className="btn primary" type="submit">Guardar</button>
            </div>
          </form>
        </div>
      )}

      {admin && nueva && (
        <section className="panel stack" id="nueva-leccion">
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
              Enlace del video
              <input value={leccionForm.videoUrl} onChange={(event) => setLeccionForm({ ...leccionForm, videoUrl: event.target.value })} placeholder="https://www.youtube.com/watch?v=" />
            </label>
            {embedDe(leccionForm.videoUrl) && (
              <iframe className="clase-frame" src={embedDe(leccionForm.videoUrl)} title="Vista del video" allowFullScreen />
            )}
            <label className="field wide">
              O sube el archivo
              <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={(event) => setVideoArchivo(event.target.files?.[0] || null)} />
            </label>
            <label className="field wide">
              Descripción
              <textarea rows={2} value={leccionForm.descripcion} onChange={(event) => setLeccionForm({ ...leccionForm, descripcion: event.target.value })} />
            </label>
            <button className="btn primary" type="submit">Guardar lección</button>
          </form>
        </section>
      )}

      {error && !creando && !editandoCurso && <p className="form-error">{error}</p>}

      {!curso && (
        <div className="tabs clase-tabs" role="tablist" aria-label="Filtrar por plan">
          <button type="button" role="tab" aria-selected={!sala} className={!sala ? "on" : ""} onClick={() => setSala("")}>Todos</button>
          {PLANES.map((plan) => (
            <button
              key={plan.id}
              type="button"
              role="tab"
              aria-selected={sala === plan.id}
              className={sala === plan.id ? "on" : ""}
              onClick={() => setSala(plan.id)}
            >
              {plan.label}
            </button>
          ))}
        </div>
      )}
      {!curso && !admin && planActivo && nivel(user) < pide(planActivo.id) && (
        <p className="muted">
          Estos cursos se abren con el plan {planActivo.abre}. <Link to="/app/suscripciones">Ver planes</Link>
        </p>
      )}

      {!curso ? (
        lista.length === 0 ? (
          <section className="panel blank">
            <h2>{sala ? "No hay cursos en este plan" : "Todavía no hay cursos"}</h2>
            <p className="muted">{sala ? "Prueba con otro plan." : "Cuando se publique uno, el video aparece aquí."}</p>
          </section>
        ) : (
        <section className="clase-grid">
          {lista.map((item) => {
            const puede = admin || nivel(user) >= pide(item.plan);
            const clases = leccionesDe(item.id);
            const primera = clases[0];
            const enPausa = clases.length > 0 && clases.every((clase) => estaPausada(clase.video_url));
            const poster = embedDe(primera?.video_url).match(/youtube\.com\/embed\/([\w-]+)/);
            return (
              <article className={puede ? "clase-card" : "clase-card locked"} key={item.id}>
                <div className="clase-portada-wrap">
                  <button
                    type="button"
                    className="clase-portada"
                    disabled={!puede}
                    onClick={() => {
                      setCursoId(item.id);
                      setLeccionId("");
                      setEditando(null);
                    }}
                  >
                    {poster ? <img src={`https://i.ytimg.com/vi/${poster[1]}/hqdefault.jpg`} alt="" /> : <span>▶</span>}
                  </button>
                  {enPausa && <span className="clase-badge">En pausa</span>}
                </div>
                <div className="clase-card-meta">
                  <div>
                    <strong>{item.nombre}</strong>
                    <small>{puede ? item.categoria || "Academia" : "No disponible en tu plan"}</small>
                  </div>
                  {admin && (
                    <div className="clase-menu">
                      <button type="button" className="clase-gear" aria-label={`Opciones de ${item.nombre}`} onClick={() => setMenu(menu === item.id ? "" : item.id)}>
                        <Icon name="settings" size={16} />
                      </button>
                      {menu === item.id && (
                        <div className="clase-drop">
                          <button type="button" onClick={() => abrirEdicion(item)}>Editar</button>
                          {clases.length > 0 && (
                            <button type="button" onClick={() => pausarCurso(item)}>{enPausa ? "Activar" : "Pausar"}</button>
                          )}
                          <button type="button" className="peligro" onClick={() => { setMenu(""); borrarCurso(item.id); }}>Eliminar</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </section>
        )
      ) : abierto && (
        <section className="clase-sala">
          <div className="clase-player">
            <button type="button" className="btn line slim" onClick={() => { setCursoId(""); setLeccionId(""); setEditando(null); }}>Volver</button>
            <Reproductor url={leccion?.video_url || ""} titulo={leccion?.nombre || curso.nombre} admin={admin} />
            <div className="clase-titulo">
              <div>
                <h2>{leccion?.nombre || curso.nombre}</h2>
                <p className="muted">{curso.nombre}{leccion?.duracion ? ` · ${leccion.duracion}` : ""}{estaPausada(leccion?.video_url) ? " · En pausa" : ""}</p>
              </div>
              {admin && leccion && (
                <div className="clase-menu">
                  <button type="button" className="clase-gear" aria-label="Opciones del video" onClick={() => setMenu(menu === leccion.id ? "" : leccion.id)}>
                    <Icon name="settings" size={16} />
                  </button>
                  {menu === leccion.id && (
                    <div className="clase-drop">
                      <button
                        type="button"
                        onClick={() => {
                          setMenu("");
                          setEditando({
                            id: leccion.id,
                            nombre: leccion.nombre,
                            descripcion: leccion.descripcion || "",
                            duracion: leccion.duracion || "",
                            videoUrl: enlaceDe(leccion.video_url),
                            pausada: estaPausada(leccion.video_url),
                          });
                        }}
                      >
                        Editar
                      </button>
                      <button type="button" onClick={() => pausarLeccion(leccion)}>{estaPausada(leccion.video_url) ? "Activar" : "Pausar"}</button>
                      <button type="button" className="peligro" onClick={() => borrarLeccion(leccion)}>Eliminar</button>
                    </div>
                  )}
                </div>
              )}
            </div>
            {leccion?.descripcion && !editando && <p>{leccion.descripcion}</p>}
            {admin && editando?.id === leccion?.id && (
              <form className="stack" onSubmit={guardarEdicion}>
                <label className="field">
                  Nombre
                  <input value={editando.nombre} onChange={(event) => setEditando({ ...editando, nombre: event.target.value })} required />
                </label>
                <label className="field">
                  Enlace
                  <input value={editando.videoUrl} onChange={(event) => setEditando({ ...editando, videoUrl: event.target.value })} placeholder="https://www.youtube.com/watch?v=" />
                </label>
                {embedDe(editando.videoUrl) && <iframe className="clase-frame" src={embedDe(editando.videoUrl)} title="Vista del video" allowFullScreen />}
                <label className="field">
                  Duración
                  <input value={editando.duracion} onChange={(event) => setEditando({ ...editando, duracion: event.target.value })} />
                </label>
                <label className="field">
                  Descripción
                  <textarea rows={2} value={editando.descripcion} onChange={(event) => setEditando({ ...editando, descripcion: event.target.value })} />
                </label>
                <div className="actions">
                  <button className="btn primary slim" type="submit">Guardar</button>
                  <button className="btn line slim" type="button" onClick={() => setEditando(null)}>Cancelar</button>
                </div>
              </form>
            )}
            <div className="stack tight">
              {notas.filter((item) => admin || item.estado === "visible").map((item) => (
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
                <textarea rows={2} value={nota} onChange={(event) => setNota(event.target.value)} />
              </label>
              <button className="btn line slim" type="submit">Publicar</button>
            </form>
          </div>
          <aside className="clase-lista">
            <div className="clase-lista-head">
              <strong>{curso.nombre}</strong>
              {admin && (
                <button type="button" className="btn line slim" onClick={() => { setNueva(true); setLeccionForm({ ...leccionForm, cursoId: curso.id }); }}>
                  Agregar
                </button>
              )}
            </div>
            {curso.descripcion && <p className="muted">{curso.descripcion}</p>}
            {mods.map((modulo) => (
              <div key={modulo.id} className="stack tight">
                <span className="clase-modulo">{modulo.nombre}</span>
                {lecciones
                  .filter((item) => item.modulo_id === modulo.id && (admin || !estaPausada(item.video_url)))
                  .map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={item.id === leccionId ? "clase-item on" : "clase-item"}
                      onClick={() => { setLeccionId(item.id); setEditando(null); }}
                    >
                      <span>{item.nombre}</span>
                      <small>{estaPausada(item.video_url) ? "En pausa" : item.duracion}</small>
                    </button>
                  ))}
              </div>
            ))}
            {leccionesDelCurso.length === 0 && <p className="muted">Este curso todavía no tiene lecciones.</p>}
          </aside>
        </section>
      )}
    </div>
  );
}
