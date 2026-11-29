import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useStore } from "../store";

export default function Documentos() {
  const { user } = useStore();
  const [docs, setDocs] = useState([]);
  const [nombre, setNombre] = useState("");
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");

  const cargar = async () => {
    const { data } = await supabase.from("documentos_ia").select("id,nombre,created_at").order("created_at", { ascending: false });
    setDocs(data || []);
  };

  useEffect(() => {
    cargar();
  }, []);

  if (user.rol !== "admin") return <Navigate to="/app" replace />;

  const leerArchivo = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError("El archivo pasa de 10 MB.");
      return;
    }
    const esPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (esPdf || file.name.toLowerCase().endsWith(".doc") || file.name.toLowerCase().endsWith(".docx")) {
      setNombre((prev) => prev || file.name);
      setError("Ese formato no se lee solo. Pega el texto en el cuadro.");
      return;
    }
    const leido = await file.text();
    setNombre((prev) => prev || file.name);
    setTexto(leido.slice(0, 20000));
    setError("");
  };

  const guardar = async (event) => {
    event.preventDefault();
    setError("");
    if (!nombre.trim() || !texto.trim()) {
      setError("Hace falta el nombre y el texto.");
      return;
    }
    const { error: fallo } = await supabase.from("documentos_ia").insert({
      user_id: user.id,
      nombre: nombre.trim(),
      texto: texto.trim().slice(0, 20000),
    });
    if (fallo) {
      setError("No se pudo guardar.");
      return;
    }
    setNombre("");
    setTexto("");
    cargar();
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Documentos del asistente</h1>
          <p className="muted">El chat lee este texto cuando responde. No entrena el modelo.</p>
        </div>
      </header>

      <form className="panel stack" onSubmit={guardar}>
        <label className="field">
          Nombre
          <input value={nombre} onChange={(event) => setNombre(event.target.value)} />
        </label>
        <label className="field">
          Archivo de texto
          <input type="file" accept=".txt,.md,text/plain" onChange={leerArchivo} />
        </label>
        <label className="field">
          Texto
          <textarea rows={8} value={texto} onChange={(event) => setTexto(event.target.value)} />
        </label>
        {error && <p className="form-error">{error}</p>}
        <button className="btn primary" type="submit">Guardar</button>
      </form>

      {docs.length === 0 ? (
        <section className="panel">
          <h2>No hay documentos</h2>
        </section>
      ) : (
        <section className="stack">
          {docs.map((item) => (
            <article className="panel panel-head" key={item.id}>
              <strong>{item.nombre}</strong>
              <button
                type="button"
                className="btn line slim"
                onClick={async () => {
                  await supabase.from("documentos_ia").delete().eq("id", item.id);
                  cargar();
                }}
              >
                Eliminar
              </button>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
