import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { supabase } from "./lib/supabase";
import { demoDaysLeft, useStore } from "./store";
import { Icon, Mark } from "./icons";
import { useTema } from "./tema";
import { useI18n } from "./i18n";

const TABS = [
  { to: "/app", key: "tablero", icon: "chart", end: true },
  { to: "/app/campanas", key: "sitios", icon: "megaphone" },
  { to: "/app/leads", key: "contactos", icon: "users" },
  { to: "/app/mas", key: "cuenta", icon: "more" },
];

const MODULES = [
  { to: "/app", key: "tablero", icon: "chart", end: true },
  { to: "/app/chat", key: "chat", icon: "sparkle" },
  { to: "/app/campanas", key: "sitios", icon: "megaphone" },
  { to: "/app/leads", key: "contactos", icon: "users" },
  { to: "/app/academia", key: "educacion", icon: "academy" },
  { to: "/app/liderazgo", key: "liderazgo", icon: "star" },
  { to: "/app/encuestas", key: "encuestas", icon: "file" },
  { to: "/app/seguimiento", key: "seguimiento", icon: "link" },
  { to: "/app/contacto", key: "contacto", icon: "chat" },
  { to: "/app/recomienda", key: "recomienda", icon: "userplus" },
  { to: "/app/avisos", key: "avisos", icon: "bell" },
  { to: "/app/reportes", key: "informes", icon: "chart" },
  { to: "/app/datos", key: "datos", icon: "settings" },
];

const TOOLS = [
  { to: "/app/inicio", key: "launchpad", icon: "launchpad", end: true },
  { to: "/app/calendarios", key: "calendarios", icon: "calendar" },
  { to: "/app/clientes-potenciales", key: "clientes", icon: "userplus" },
  { to: "/app/automatizacion", key: "automatizacion", icon: "flow" },
  { to: "/app/suscripciones", key: "suscripciones", icon: "repeat" },
  { to: "/app/multimedia", key: "multimedia", icon: "image" },
];

const PRONTO = [
  { to: "/app/conversaciones", key: "conversaciones", icon: "chat" },
  { to: "/app/pagos", key: "pagos", icon: "card" },
  { to: "/app/reputacion", key: "reputacion", icon: "star" },
  { to: "/app/integraciones", key: "marketing", icon: "link" },
];

export function menuGroups(user) {
  const cuenta = [{ to: "/app/mas", key: "cuenta", icon: "more" }];
  if (user?.rol === "admin") {
    cuenta.unshift({ to: "/app/comentarios", key: "comentarios", icon: "chat" });
    cuenta.unshift({ to: "/app/documentos", key: "documentos", icon: "file" });
    cuenta.unshift({ to: "/app/usuarios", key: "cuentas", icon: "users" });
  }
  return [
    { label: "plataforma", items: MODULES },
    { label: "herramientas", items: TOOLS },
    { label: "pronto", items: PRONTO, plegable: true },
    { label: "tuCuenta", items: cuenta },
  ];
}

function cuenta(user, days, t) {
  if (user.rol === "admin") return t("administrador");
  if (user.rol === "soporte") return t("soporte");
  if (days !== null && days > 0) return `${t("demo")} · ${days} ${t("dias")}`;
  if (days === 0) return t("demoFin");
  return String(user.membresia || "").replace("Contact2me ", "");
}

export function Back({ to, label }) {
  const { t } = useI18n();
  return (
    <NavLink to={to} className="back">
      <Icon name="back" size={18} />
      {label || t("volver")}
    </NavLink>
  );
}

export default function Shell({ children }) {
  const { user, leadsFor } = useStore();
  const { resuelto } = useTema();
  const { t } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const [avisos, setAvisos] = useState(0);
  const location = useLocation();
  const [pronto, setPronto] = useState(() => PRONTO.some((item) => location.pathname.startsWith(item.to)));
  const fresh = leadsFor(user).filter((lead) => lead.estado === "nuevo").length;
  useEffect(() => {
    supabase
      .from("notificaciones")
      .select("id", { count: "exact", head: true })
      .eq("activa", true)
      .then(({ count }) => setAvisos(count || 0));
  }, []);
  const days = demoDaysLeft(user);
  const groups = menuGroups(user);
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="shell" data-tema={resuelto}>
      {menuOpen && <button type="button" className="scrim" aria-label={t("cerrarMenu")} onClick={closeMenu} />}
      <aside className={menuOpen ? "side open" : "side"}>
        <div className="side-brand">
          <Mark size={32} />
          <strong>c2-me.app</strong>
        </div>
        <nav className="side-nav">
          {groups.map((group) => (
            <div key={group.label}>
              {group.plegable ? (
                <button
                  type="button"
                  className="side-label side-fold"
                  aria-expanded={pronto}
                  onClick={() => setPronto((valor) => !valor)}
                >
                  {t(group.label)}
                  <Icon name="forward" size={12} />
                </button>
              ) : (
                <p className="side-label">{t(group.label)}</p>
              )}
              {(!group.plegable || pronto) && group.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className="side-link" onClick={closeMenu}>
                  <Icon name={item.icon} />
                  <span>{t(item.key)}</span>
                  {item.to === "/app/leads" && fresh > 0 && <em className="count">{fresh}</em>}
                  {item.to === "/app/avisos" && avisos > 0 && <em className="count">{avisos}</em>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <NavLink to="/app/mas" className="side-user" onClick={closeMenu}>
          {user.fotoUrl ? <img className="who" src={user.fotoUrl} alt="" /> : null}
          <span className="side-user-copy">
            <strong>{user.nombre}</strong>
            <small>{cuenta(user, days, t)}</small>
          </span>
          <Icon name="forward" size={16} />
        </NavLink>
      </aside>

      <div className="stage">
        <header className="topbar">
          <div className="topbar-brand">
            <button type="button" className="menu-button" aria-label={t("abrirMenu")} onClick={() => setMenuOpen(true)}>
              <Icon name="menu" size={18} />
            </button>
            <Mark size={28} />
            <span>c2-me.app</span>
          </div>
          <NavLink to="/app/avisos" className="btn line slim bell" aria-label={t("avisos")}>
            <Icon name="bell" size={18} />
            {avisos > 0 && <i className="dot" />}
          </NavLink>
        </header>
        <main className="content">{children}</main>
        <nav className="tabbar">
          {TABS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className="tab" onClick={closeMenu}>
              <span className="tab-icon">
                <Icon name={item.icon} size={22} />
                {item.to === "/app/leads" && fresh > 0 && <i className="dot" />}
              </span>
              <span>{t(item.key)}</span>
            </NavLink>
          ))}
          <button type="button" className="tab" onClick={() => setMenuOpen(true)}>
            <span className="tab-icon">
              <Icon name="menu" size={22} />
            </span>
            <span>{t("menu")}</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
