import { useEffect, useState } from "react";
import { useStore } from "../store";
import { useI18n } from "../i18n";
import { Icon, Mark } from "../icons";

const MESSAGES = {
  config: "Falta conectar la base de datos. Agrega el archivo .env con las llaves de Supabase.",
  conexion: "No se pudo conectar con el servidor. Revisa tu conexión e intenta otra vez.",
  credenciales: "Usuario o clave incorrectos.",
  pausada: "Esta cuenta está en pausa. Pide al administrador que la active.",
};

export default function Login() {
  const { login, configured } = useStore();
  const { t } = useI18n();
  const [form, setForm] = useState({ usuario: "", clave: "" });
  const [error, setError] = useState(() => MESSAGES[sessionStorage.getItem("c2m-salida")] || "");
  useEffect(() => {
    sessionStorage.removeItem("c2m-salida");
  }, []);
  const [sending, setSending] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (sending) return;
    const usuario = form.usuario.trim();
    if (!usuario || !form.clave) {
      setError("Escribe tu usuario y tu clave.");
      return;
    }
    setError("");
    setSending(true);
    const result = await login(usuario, form.clave);
    setSending(false);
    if (!result.ok) setError(MESSAGES[result.reason] || MESSAGES.credenciales);
  };

  return (
    <div className="login">
      <aside className="login-aside">
        <div className="login-aside-inner">
          <div className="brand-row light">
            <Mark size={42} />
            <span>c2-me.app</span>
          </div>
          <h2>Tus campañas, tus contactos y tus reportes en un solo panel.</h2>
          <p>
            Publica la página de cada campaña, recibe los contactos que dejan sus datos
            y dale seguimiento hasta el cierre.
          </p>
          <ul>
            <li>Sitios con encuesta</li>
            <li>Contactos e informes</li>
            <li>Cursos según tu plan</li>
          </ul>
        </div>
      </aside>

      <main className="login-main">
        <div className="login-card">
          <div className="brand-row mobile-only">
            <Mark size={40} />
            <span>c2-me.app</span>
          </div>
          <h1>{t("entrar")}</h1>
          <p className="muted">Usa el usuario y la clave de tu cuenta.</p>
          <form onSubmit={submit} className="stack">
            <label className="field">
              <span>Usuario o correo electrónico</span>
              <input
                name="usuario"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck="false"
                value={form.usuario}
                onChange={(event) => setForm({ ...form, usuario: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Clave</span>
              <div className="pass">
                <input
                  name="clave"
                  type={showPass ? "text" : "password"}
                  autoComplete="current-password"
                  value={form.clave}
                  onChange={(event) => setForm({ ...form, clave: event.target.value })}
                />
                <button
                  type="button"
                  className="pass-eye"
                  aria-label={showPass ? "Ocultar clave" : "Ver clave"}
                  onClick={() => setShowPass((prev) => !prev)}
                >
                  <Icon name={showPass ? "eyeOff" : "eye"} size={20} />
                </button>
              </div>
            </label>
            {error && <p className="form-error">{error}</p>}
            <button className="btn primary" type="submit" disabled={sending}>
              {sending ? "Entrando…" : "Entrar"}
            </button>
          </form>
          {!configured && !error && <p className="login-note">{MESSAGES.config}</p>}
        </div>
      </main>
    </div>
  );
}
