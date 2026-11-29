import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { useStore } from "../store";

export default function Liderazgo() {
  const { user } = useStore();
  const admin = user.rol === "admin";
  const [url, setUrl] = useState("");
  const [guardado, setGuardado] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
      .from("ajustes")
      .select("valor")
      .eq("clave", "nla_url")
      .maybeSingle()
      .then(({ data }) => setUrl(data?.valor || ""));
  }, []);

  const guardar = async (event) => {
    event.preventDefault();
    setError("");
    setGuardado(false);
    const { error: fallo } = await supabase.from("ajustes").upsert({ clave: "nla_url", valor: url.trim() });
    if (fallo) {
      setError("No se pudo guardar el enlace.");
      return;
    }
    setGuardado(true);
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Network Leadership Academy</h1>
          <p className="muted">Un enlace externo. Se abre en otra pestaña.</p>
        </div>
      </header>

      {admin ? (
        <form className="panel stack" onSubmit={guardar}>
          <label className="field">
            Enlace
            <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" />
          </label>
          {error && <p className="form-error">{error}</p>}
          {guardado && <p className="muted">Guardado.</p>}
          <button className="btn primary" type="submit">Guardar enlace</button>
        </form>
      ) : url.trim() ? (
        <a className="btn primary" href={url.trim()} target="_blank" rel="noreferrer">
          Abrir
        </a>
      ) : (
        <section className="panel">
          <h2>Todavía no está configurado</h2>
          <p className="muted">No se ha configurado el enlace del Network Leadership Academy.</p>
        </section>
      )}
    </div>
  );
}
