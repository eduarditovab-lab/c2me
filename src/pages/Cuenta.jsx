import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { demoDaysLeft, useStore } from "../store";
import { Icon } from "../icons";
import { subirMedio } from "../lib/medios";
import { TEMAS, useTema } from "../tema";
import { useI18n } from "../i18n";

const SECCIONES = [
  ["perfil", "Perfil"],
  ["preferencias", "Preferencias"],
  ["plan", "Plan"],
  ["seguridad", "Seguridad"],
];

const ZONAS = [
  ["America/Costa_Rica", "Costa Rica"],
  ["America/Mexico_City", "Ciudad de México"],
  ["America/Bogota", "Bogotá"],
  ["America/Lima", "Lima"],
  ["America/New_York", "Nueva York"],
  ["Europe/Madrid", "Madrid"],
];

function inicial(nombre) {
  return String(nombre || "?").trim().charAt(0).toUpperCase() || "?";
}

export function MenuCuenta({ ancla, avisos, onClose, onAjustes }) {
  const { user, logout } = useStore();
  const { preferencia, elegir } = useTema();
  const navigate = useNavigate();
  const [tema, setTema] = useState(false);
  const correo = user.correo || user.usuario || "";

  useEffect(() => {
    const cerrar = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [onClose]);

  const ir = (to) => {
    onClose();
    navigate(to);
  };

  const ancho = 280;
  const left = ancla
    ? Math.max(8, Math.min(ancla.left, window.innerWidth - ancho - 8))
    : 12;
  const bottom = ancla ? Math.max(8, window.innerHeight - ancla.top + 8) : 72;

  return (
    <>
      <button type="button" className="cuenta-scrim" aria-label="Cerrar cuenta" onClick={onClose} />
      <div className="cuenta-menu" style={{ left, bottom, width: ancho }} role="menu">
        <button type="button" className="cuenta-menu-user" onClick={() => onAjustes("perfil")}>
          {user.fotoUrl ? <img src={user.fotoUrl} alt="" /> : <span className="cuenta-inicial">{inicial(user.nombre)}</span>}
          <span>{correo || user.nombre}</span>
          <Icon name="forward" size={16} />
        </button>
        <button type="button" onClick={() => ir("/app/avisos")}>
          <Icon name="bell" size={18} />
          <span>Avisos</span>
          {avisos > 0 && <i className="cuenta-dot" />}
        </button>
        <button type="button" onClick={() => onAjustes("perfil")}>
          <Icon name="settings" size={18} />
          <span>Configuración de la cuenta</span>
        </button>
        <button type="button" className={tema ? "on" : ""} onClick={() => setTema((valor) => !valor)}>
          <Icon name="monitor" size={18} />
          <span>Apariencia</span>
          <Icon name="forward" size={14} />
        </button>
        {tema && (
          <div className="cuenta-sub">
            {TEMAS.map(([id, label]) => (
              <button key={id} type="button" className={preferencia === id ? "on" : ""} onClick={() => elegir(id)}>
                {label}
              </button>
            ))}
          </div>
        )}
        <button type="button" onClick={() => ir("/app/contacto")}>
          <Icon name="chat" size={18} />
          <span>Soporte</span>
        </button>
        <button type="button" onClick={() => ir("/app")}>
          <Icon name="home" size={18} />
          <span>Página de inicio</span>
        </button>
        <button
          type="button"
          className="cuenta-salir"
          onClick={async () => {
            onClose();
            await logout();
            navigate("/");
          }}
        >
          <Icon name="logout" size={18} />
          <span>Cerrar sesión</span>
        </button>
      </div>
    </>
  );
}

function Fila({ titulo, texto, children }) {
  return (
    <div className="cuenta-fila">
      <div>
        <strong>{titulo}</strong>
        <p>{texto}</p>
      </div>
      {children}
    </div>
  );
}

export function AjustesCuenta({ seccion, onClose, enPagina = false }) {
  const { user, updateProfile } = useStore();
  const { setPreferencia } = useI18n();
  const navigate = useNavigate();
  const [actual, setActual] = useState(seccion || "perfil");
  const [nombre, setNombre] = useState(user.nombre || "");
  const [correo, setCorreo] = useState(user.correo || "");
  const [idioma, setIdioma] = useState(user.idioma || "Automático");
  const [zona, setZona] = useState(user.zonaHoraria || "America/Costa_Rica");
  const [clave, setClave] = useState("");
  const [clave2, setClave2] = useState("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const days = demoDaysLeft(user);

  useEffect(() => {
    setActual(seccion || "perfil");
  }, [seccion]);

  const guardar = async (patch) => {
    setError("");
    const result = await updateProfile(patch);
    setNota(result.ok ? "Guardado" : "No se pudo guardar.");
  };

  const subirFoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setError("La foto tiene que ser una imagen de hasta 5 MB.");
      return;
    }
    const result = await subirMedio(user.id, file, "Foto");
    if (!result.ok) {
      setError("No se pudo subir la foto.");
      return;
    }
    await guardar({ fotoUrl: result.url });
  };

  const cambiarClave = async (event) => {
    event.preventDefault();
    setError("");
    setNota("");
    if (clave.length < 6) {
      setError("La clave nueva necesita al menos 6 caracteres.");
      return;
    }
    if (clave !== clave2) {
      setError("Las dos claves no coinciden.");
      return;
    }
    const { error: fallo } = await supabase.auth.updateUser({ password: clave });
    if (fallo) {
      setError("No se pudo cambiar la clave.");
      return;
    }
    setClave("");
    setClave2("");
    setNota("Clave actualizada.");
  };

  const cuerpo = (
    <>
      {actual === "perfil" && (
        <div className="cuenta-cuerpo">
          <h2>Perfil</h2>
          <p className="muted">Así apareces en la cuenta y en la tarjeta pública.</p>
          <Fila titulo="Avatar" texto="Elige una foto para tu cuenta.">
            <label className="cuenta-avatar">
              {user.fotoUrl ? <img src={user.fotoUrl} alt="" /> : <span>{inicial(user.nombre)}</span>}
              <input type="file" accept="image/*" onChange={subirFoto} />
            </label>
          </Fila>
          <Fila titulo="Nombre" texto="El nombre que ven en el menú y en la tarjeta.">
            <input
              value={nombre}
              maxLength={100}
              onChange={(event) => setNombre(event.target.value)}
              onBlur={() => nombre.trim() && nombre !== user.nombre && guardar({ nombre: nombre.trim() })}
            />
          </Fila>
          <Fila titulo="Usuario" texto="Identificador de la cuenta y de tu enlace público.">
            <code>{user.username}</code>
          </Fila>
          <Fila titulo="Correo electrónico" texto="El correo asociado a esta cuenta.">
            <input
              type="email"
              value={correo}
              onChange={(event) => setCorreo(event.target.value)}
              onBlur={() => correo.trim() !== (user.correo || "") && guardar({ correo: correo.trim() })}
            />
          </Fila>
        </div>
      )}
      {actual === "preferencias" && (
        <div className="cuenta-cuerpo">
          <h2>Preferencias</h2>
          <p className="muted">Idioma y zona que usa esta cuenta.</p>
          <Fila titulo="Idioma" texto="Español, inglés, o el del dispositivo.">
            <select
              value={idioma}
              onChange={(event) => {
                const valor = event.target.value;
                setIdioma(valor);
                setPreferencia(valor);
                guardar({ idioma: valor });
              }}
            >
              <option value="Automático">Automático</option>
              <option value="Español">Español</option>
              <option value="English">English</option>
            </select>
          </Fila>
          <Fila titulo="Zona horaria" texto="Sirve para leer el país de los teléfonos.">
            <select
              value={zona}
              onChange={(event) => {
                setZona(event.target.value);
                guardar({ zonaHoraria: event.target.value });
              }}
            >
              {ZONAS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </Fila>
        </div>
      )}
      {actual === "plan" && (
        <div className="cuenta-cuerpo">
          <h2>Plan</h2>
          <p className="muted">La membresía de esta cuenta.</p>
          <Fila titulo="Membresía" texto={days !== null ? (days > 0 ? `Te quedan ${days} días de prueba.` : "La prueba ya terminó.") : "El plan activo de la cuenta."}>
            <strong>{String(user.membresia || "").replace("Contact2me ", "")}</strong>
          </Fila>
          <button type="button" className="btn line" onClick={() => { onClose?.(); navigate("/app/suscripciones"); }}>
            Ver planes
          </button>
        </div>
      )}
      {actual === "seguridad" && (
        <form className="cuenta-cuerpo" onSubmit={cambiarClave}>
          <h2>Seguridad</h2>
          <p className="muted">Cambia la clave con la que entras.</p>
          <label className="field">
            Clave nueva
            <input type="password" value={clave} autoComplete="new-password" onChange={(event) => setClave(event.target.value)} />
          </label>
          <label className="field">
            Repite la clave
            <input type="password" value={clave2} autoComplete="new-password" onChange={(event) => setClave2(event.target.value)} />
          </label>
          <button className="btn primary" type="submit">Actualizar clave</button>
        </form>
      )}
      {error && <p className="form-error">{error}</p>}
      {nota && !error && <p className="muted">{nota}</p>}
    </>
  );

  const panel = (
    <div className={enPagina ? "cuenta-dialog pagina" : "cuenta-dialog"} role="dialog" aria-label="Configuración de la cuenta">
      <aside>
        <strong>Configuración de la cuenta</strong>
        {SECCIONES.map(([id, label]) => (
          <button key={id} type="button" className={actual === id ? "on" : ""} onClick={() => { setActual(id); setNota(""); setError(""); }}>
            {id === "perfil" && (user.fotoUrl ? <img src={user.fotoUrl} alt="" /> : <span className="cuenta-inicial">{inicial(user.nombre)}</span>)}
            <span>{id === "perfil" ? (user.correo || user.nombre) : label}</span>
          </button>
        ))}
        {user.rol === "admin" && (
          <div className="cuenta-admin">
            <button type="button" onClick={() => { onClose?.(); navigate("/app/usuarios"); }}>Cuentas</button>
            <button type="button" onClick={() => { onClose?.(); navigate("/app/comentarios"); }}>Comentarios</button>
          </div>
        )}
      </aside>
      <div className="cuenta-main">
        {onClose && (
          <button type="button" className="cuenta-cerrar" aria-label="Cerrar" onClick={onClose}>×</button>
        )}
        {cuerpo}
      </div>
    </div>
  );

  if (enPagina) return panel;

  return (
    <div className="cuenta-velo" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      {panel}
    </div>
  );
}
