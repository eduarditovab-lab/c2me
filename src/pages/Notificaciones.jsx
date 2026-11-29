import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useStore } from "../store";

export default function Notificaciones() {
  const { user } = useStore();
  const admin = user.rol === "admin";
  const [avisos, setAvisos] = useState([]);
  const [form, setForm] = useState({ titulo: "", cuerpo: "", prioridad: "normal" });
  const [error, setError] = useState("");

  const cargar = async () => {
    const { data } = await supabase.from("notificaciones").select("*").order("created_at", { ascending: false });
    setAvisos(data || []);
  };

  useEffect(() => {
    cargar();
  }, []);

  const crear = async (event) => {
    event.preventDefault();
    setError("");
    const { error: fallo } = await supabase.from("notificaciones").insert({
      titulo: form.titulo.trim(),
      cuerpo: form.cuerpo.trim(),
      prioridad: form.prioridad,
      activa: true,
    });
    if (fallo) {
      setError("No se pudo publicar el aviso.");
      return;
    }
    setForm({ titulo: "", cuerpo: "", prioridad: "normal" });
    cargar();
  };

  const visibles = admin ? avisos : avisos.filter((item) => item.activa);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Avisos</h1>
          <p className="muted">Lo que el equipo publica para todas las cuentas.</p>
        </div>
      </header>

      {admin && (
        <form className="panel stack" onSubmit={crear}>
          <h2>Nuevo aviso</h2>
          <label className="field">
            Título
            <input value={form.titulo} onChange={(event) => setForm({ ...form, titulo: event.target.value })} required />
          </label>
          <label className="field">
            Texto
            <textarea rows={3} value={form.cuerpo} onChange={(event) => setForm({ ...form, cuerpo: event.target.value })} />
          </label>
          <label className="field">
            Prioridad
            <select value={form.prioridad} onChange={(event) => setForm({ ...form, prioridad: event.target.value })}>
              <option value="normal">Normal</option>
              <option value="alta">Alta</option>
            </select>
          </label>
          {error && <p className="form-error">{error}</p>}
          <button className="btn primary" type="submit">Publicar</button>
        </form>
      )}

      {visibles.length === 0 ? (
        <section className="panel">
          <h2>No hay avisos</h2>
        </section>
      ) : (
        <section className="stack">
          {visibles.map((item) => (
            <article className="panel stack" key={item.id}>
              <div className="panel-head">
                <h2>{item.titulo}</h2>
                <span className="muted">{item.prioridad === "alta" ? "Alta" : "Normal"} · {item.activa ? "Activa" : "Pausada"}</span>
              </div>
              {item.cuerpo && <p>{item.cuerpo}</p>}
              {admin && (
                <div className="stack">
                  <button
                    type="button"
                    className="btn line"
                    onClick={async () => {
                      await supabase.from("notificaciones").update({ activa: !item.activa }).eq("id", item.id);
                      cargar();
                    }}
                  >
                    {item.activa ? "Pausar" : "Activar"}
                  </button>
                  <button
                    type="button"
                    className="btn line"
                    onClick={async () => {
                      await supabase.from("notificaciones").delete().eq("id", item.id);
                      cargar();
                    }}
                  >
                    Eliminar
                  </button>
                </div>
              )}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
