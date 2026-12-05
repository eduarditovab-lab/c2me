import { useState } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useStore } from "../store";
import { useI18n } from "../i18n";
import { Back } from "../shell";
import { formatoTokens, saldoTokens } from "../lib/planes";

const PLANES = ["Contact2me Demo", "Contact2me Basic", "Contact2me Pro", "Contact2me Premium", "Equipo"];
const ORDEN_ROL = { cliente: 0, soporte: 1, admin: 2 };
const ROLES = [
  { id: "cliente", label: "Cliente" },
  { id: "soporte", label: "Soporte" },
  { id: "admin", label: "Administrador" },
];
const VACIO = {
  nombre: "",
  usuario: "",
  username: "",
  correo: "",
  clave: "",
  rol: "cliente",
  membresia: "Contact2me Demo",
  codigo: "",
};

export function planCorto(membresia) {
  return String(membresia || "Sin plan").replace("Contact2me ", "");
}

export function TokensDe({ person, campaigns }) {
  const { gastado, queda } = saldoTokens(person, campaigns);
  return (
    <p className="muted">
      {formatoTokens(gastado)} gastados
      {queda == null ? " · sin tope" : ` · ${formatoTokens(queda)} restantes`}
    </p>
  );
}

export function LandingsDeUsuario({ personId, campaigns }) {
  const [abierto, setAbierto] = useState(false);
  const lista = campaigns.filter((item) => item.userId === personId);
  const conPagina = lista.filter((item) => item.landing?.titulo).length;
  return (
    <div className="admin-landings">
      <button type="button" className="btn line slim" onClick={() => setAbierto((valor) => !valor)}>
        {conPagina} {conPagina === 1 ? "landing" : "landings"}
      </button>
      {abierto && (
        lista.length === 0 ? (
          <p className="muted">Esta cuenta todavía no tiene landings.</p>
        ) : (
          <div className="stack tight">
            {lista.map((item) => (
              <div className="admin-landing" key={item.id}>
                <span>
                  <strong>{item.nombre}</strong>
                  <small>
                    {item.landing?.titulo ? (item.estado === "pausada" ? "Pausada" : "Activa") : "Sin página"}
                  </small>
                </span>
                {item.slug && item.landing?.titulo && (
                  <a className="btn ghost slim" href={`/c/${item.slug}`} target="_blank" rel="noreferrer">Abrir</a>
                )}
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}

export default function Users() {
  const { user, db, reload } = useStore();
  const { t } = useI18n();
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [creando, setCreando] = useState(false);
  const [form, setForm] = useState(VACIO);
  const [abierto, setAbierto] = useState(false);
  const [buscar, setBuscar] = useState("");
  if (user.rol !== "admin") return <Navigate to="/app" replace />;
  const texto = buscar.trim().toLowerCase();
  const lista = [...db.users]
    .filter((person) => !texto || `${person.nombre} ${person.username} ${person.codigo} ${person.membresia}`.toLowerCase().includes(texto))
    .sort((a, b) => {
      const porRol = (ORDEN_ROL[a.rol] ?? 9) - (ORDEN_ROL[b.rol] ?? 9);
      if (porRol !== 0) return porRol;
      return String(a.nombre || "").localeCompare(String(b.nombre || ""), "es", { sensitivity: "base" });
    });

  const poner = (campo, valor) => setForm((prev) => ({ ...prev, [campo]: valor }));

  const cambiar = async (person, campo, valor) => {
    setError("");
    const { error: fallo } = await supabase.from("perfiles").update({ [campo]: valor }).eq("id", person.id);
    if (fallo) {
      const texto = fallo.message || "";
      if (texto.includes("administrador activo")) setError("Tiene que quedar al menos un administrador activo.");
      else if (texto.includes("membresia_check")) setError("Ese plan no existe.");
      else if (fallo.code === "23505") setError("Ese código o usuario ya lo tiene otra cuenta.");
      else setError("No se pudo actualizar esa cuenta.");
      return;
    }
    await reload();
  };

  const crear = async (event) => {
    event.preventDefault();
    setError("");
    setAviso("");
    setCreando(true);
    const { error: fallo } = await supabase.rpc("crear_cuenta", {
      p_usuario: form.usuario.trim(),
      p_nombre: form.nombre.trim(),
      p_username: form.username.trim(),
      p_correo: form.correo.trim(),
      p_clave: form.clave,
      p_rol: form.rol,
      p_membresia: form.membresia,
      p_codigo: form.codigo.trim(),
    });
    setCreando(false);
    if (fallo) {
      const texto = fallo.message || "";
      setError(texto.includes("ya existe") || texto.includes("Completa") || texto.includes("No autorizado")
        ? texto.replace(/^.*ERROR:\s*/, "").split("\n")[0]
        : "No se pudo crear la cuenta.");
      return;
    }
    setForm(VACIO);
    setAbierto(false);
    setAviso("Cuenta creada. Ya puede entrar con ese usuario.");
    await reload();
  };

  return (
    <div className="page">
      <Back to="/app/mas" label="Cuenta" />
      <header className="page-head">
        <div>
          <p className="eyebrow">{t("quienes")}</p>
          <h1>{t("cuentas")}</h1>
          <p className="muted">{db.users.length} {db.users.length === 1 ? "cuenta" : "cuentas"}</p>
        </div>
        <button type="button" className={abierto ? "btn line slim" : "btn primary slim"} onClick={() => setAbierto((valor) => !valor)}>
          {abierto ? "Cerrar" : "Nueva cuenta"}
        </button>
      </header>
      {error && <p className="form-error">{error}</p>}
      {aviso && <p className="muted">{aviso}</p>}

      {abierto && (
      <form className="panel stack" onSubmit={crear}>
        <h2>Nueva cuenta</h2>
        <div className="settings-grid">
          <label className="field">
            Nombre
            <input value={form.nombre} onChange={(event) => poner("nombre", event.target.value)} required />
          </label>
          <label className="field">
            Usuario
            <input value={form.usuario} onChange={(event) => poner("usuario", event.target.value)} autoCapitalize="none" required />
          </label>
          <label className="field">
            Nombre público
            <input value={form.username} onChange={(event) => poner("username", event.target.value)} autoCapitalize="none" placeholder="Si lo dejas vacío, usa el usuario" />
          </label>
          <label className="field">
            Correo
            <input type="email" value={form.correo} onChange={(event) => poner("correo", event.target.value)} required />
          </label>
          <label className="field">
            Clave
            <input type="password" value={form.clave} onChange={(event) => poner("clave", event.target.value)} autoComplete="new-password" required />
          </label>
          <label className="field">
            Código
            <input value={form.codigo} onChange={(event) => poner("codigo", event.target.value)} placeholder="C2M-0001" />
          </label>
          <label className="field">
            Plan
            <select value={form.membresia} onChange={(event) => poner("membresia", event.target.value)}>
              {PLANES.map((plan) => (
                <option key={plan} value={plan}>{plan.replace("Contact2me ", "")}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Rol
            <select value={form.rol} onChange={(event) => poner("rol", event.target.value)}>
              {ROLES.map((rol) => (
                <option key={rol.id} value={rol.id}>{rol.label}</option>
              ))}
            </select>
          </label>
        </div>
        <button className="btn primary" type="submit" disabled={creando}>
          {creando ? "Creando..." : "Crear cuenta"}
        </button>
      </form>
      )}

      {db.users.length > 4 && (
        <label className="search">
          <input value={buscar} onChange={(event) => setBuscar(event.target.value)} placeholder="Buscar por nombre, usuario, código o plan" />
        </label>
      )}

      <div className="stack tight">
        {lista.length === 0 && <p className="muted">Ninguna cuenta coincide.</p>}
        {lista.map((person) => {
          const propia = person.id === user.id;
          const planes = PLANES.map((plan) =>
            plan.replace("Contact2me ", "") === String(person.membresia || "").replace("Contact2me ", "")
              ? person.membresia
              : plan
          );
          const activa = person.activo !== false;
          return (
            <article className={activa ? "panel user-row" : "panel user-row paused"} key={person.id}>
              <div className="panel-head">
                <div>
                  <strong>{person.nombre}{propia ? " (tú)" : ""}</strong>
                  <p className="muted">@{person.username} · {planCorto(person.membresia)}</p>
                  <TokensDe person={person} campaigns={db.campaigns} />
                </div>
                <LandingsDeUsuario personId={person.id} campaigns={db.campaigns} />
                <button
                  type="button"
                  className={activa ? "btn slim line" : "btn slim ghost"}
                  disabled={propia}
                  title={propia ? "No puedes pausar tu propia cuenta." : ""}
                  onClick={() => {
                    if (activa && !window.confirm(`¿Pausar la cuenta de ${person.nombre}? No podrá entrar hasta que la actives.`)) return;
                    cambiar(person, "activo", !activa);
                  }}
                >
                  {activa ? "Activa" : "Pausada"}
                </button>
              </div>
              <div className="user-fields">
                <label className="field">
                  Código
                  <input
                    key={`${person.id}-${person.codigo}`}
                    defaultValue={person.codigo}
                    onBlur={(event) => {
                      const valor = event.target.value.trim();
                      if (valor !== (person.codigo || "")) cambiar(person, "codigo", valor);
                    }}
                  />
                </label>
                <label className="field">
                  Plan
                  <select value={person.membresia} onChange={(event) => cambiar(person, "membresia", event.target.value)}>
                    {planes.map((plan) => (
                      <option key={plan} value={plan}>{plan.replace("Contact2me ", "")}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Rol
                  <select
                    value={person.rol}
                    disabled={propia}
                    title={propia ? "Tu propio rol lo cambia otro administrador." : ""}
                    onChange={(event) => cambiar(person, "rol", event.target.value)}
                  >
                    {ROLES.map((rol) => (
                      <option key={rol.id} value={rol.id}>{rol.label}</option>
                    ))}
                  </select>
                </label>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
