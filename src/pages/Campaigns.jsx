import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { useI18n } from "../i18n";
import { Icon } from "../icons";
import { campanasPropias, formatoTokens, tokensDeCampana, tokensGastados, topeCampanas, topeTokens } from "../lib/planes";
import Landing from "./Landing";

function editado(fecha) {
  if (!fecha) return "Sin fecha";
  const texto = new Date(fecha).toLocaleDateString("es-CR", { day: "numeric", month: "short", year: "numeric" });
  return `Editado ${texto.replace(".", "")}`;
}

export default function Campaigns() {
  const { user, campaignsFor, db, saveCampaign, removeCampaign } = useStore();
  const { t } = useI18n();
  const campaigns = campaignsFor(user);
  const tope = topeCampanas(user);
  const usadas = campanasPropias(user, db.campaigns);
  const gastadoTokens = tokensGastados(db.campaigns, user.id);
  const cupoTokens = topeTokens(user);
  const lleno = tope !== null && usadas >= tope;
  const [tipo, setTipo] = useState("todas");
  const [busca, setBusca] = useState("");
  const [menuId, setMenuId] = useState("");
  const [aviso, setAviso] = useState("");
  const menuRef = useRef(null);
  const video = campaigns.filter((item) => item.tipo !== "audiencia");
  const lanzamiento = campaigns.filter((item) => item.tipo === "audiencia");
  const porTipo = tipo === "video" ? video : tipo === "audiencia" ? lanzamiento : campaigns;
  const consulta = busca.trim().toLowerCase();
  const lista = consulta ? porTipo.filter((item) => item.nombre.toLowerCase().includes(consulta)) : porTipo;

  useEffect(() => {
    if (!menuId) return undefined;
    const cerrar = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuId("");
    };
    document.addEventListener("pointerdown", cerrar);
    return () => document.removeEventListener("pointerdown", cerrar);
  }, [menuId]);

  const cambiarEstado = async (item) => {
    setMenuId("");
    setAviso("");
    const result = await saveCampaign({
      ...item,
      estado: item.estado === "pausada" ? "activa" : "pausada",
    });
    if (!result.ok) setAviso("No se pudo cambiar el estado de la campaña.");
  };

  const eliminar = async (item) => {
    if (!window.confirm(`¿Eliminar «${item.nombre}»?`)) return;
    setMenuId("");
    setAviso("");
    const result = await removeCampaign(item.id);
    if (!result.ok) setAviso("No se pudo eliminar la campaña.");
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{t("sitios")}</h1>
          <p className="muted">
            Páginas para recibir contactos. Ábrela para cambiarla con la IA. El icono de configuración edita, pausa o elimina.{tope === null ? ` ${campaigns.length} en esta cuenta.` : ""}
          </p>
          <p className="token-count" title="Cupo del plan y tokens gastados">
            {cupoTokens != null ? `${formatoTokens(cupoTokens)} / ${formatoTokens(gastadoTokens)} tokens` : `${formatoTokens(gastadoTokens)} tokens`}
          </p>
        </div>
        {lleno ? (
          <span className="btn primary slim disabled" aria-disabled="true" title={`Tu plan permite ${tope} ${tope === 1 ? "campaña" : "campañas"}.`}>
            <Icon name="plus" size={16} />
            Nuevo
          </span>
        ) : (
          <Link to="/app/chat?nueva=1" className="btn primary slim">
            <Icon name="plus" size={16} />
            Nueva campaña
          </Link>
        )}
      </header>

      {tope !== null && (
        <section className="cap-meter">
          <div className="cap-meter-text">
            <strong>{usadas} de {tope} {tope === 1 ? "campaña" : "campañas"}</strong>
            {lleno && (
              <span className="muted">
                Llegaste al tope de tu plan. <Link to="/app/suscripciones">Ver planes</Link>
              </span>
            )}
          </div>
          <div className="bar">
            <span style={{ width: `${Math.min(100, (usadas / Math.max(1, tope)) * 100)}%` }} />
          </div>
        </section>
      )}

      <div className="proyecto-tools">
        <label className="proyecto-search">
          <Icon name="search" size={16} />
          <input
            value={busca}
            onChange={(event) => setBusca(event.target.value)}
            placeholder="Buscar campañas"
            aria-label="Buscar campañas"
          />
        </label>
        <div className="type-switch">
          <button type="button" className={tipo === "todas" ? "on" : ""} onClick={() => setTipo("todas")}>
            Todas ({campaigns.length})
          </button>
          <button type="button" className={tipo === "video" ? "on" : ""} onClick={() => setTipo("video")}>
            Video ({video.length})
          </button>
          <button type="button" className={tipo === "audiencia" ? "on" : ""} onClick={() => setTipo("audiencia")}>
            Lanzamiento ({lanzamiento.length})
          </button>
        </div>
      </div>

      {aviso && <p className="form-error">{aviso}</p>}

      {lista.length === 0 ? (
        <section className="panel blank">
          <h2>{campaigns.length === 0 ? "Todavía no hay campañas" : "Nada en esta vista"}</h2>
          <p className="muted">
            {campaigns.length === 0
              ? "Pulsa Nueva campaña, ponle nombre y después sigue en el chat."
              : consulta
                ? "Ninguna campaña coincide con la búsqueda."
                : "No hay campañas de este tipo."}
          </p>
          {campaigns.length === 0 && !lleno ? (
            <Link to="/app/chat?nueva=1" className="btn primary slim">Nueva campaña</Link>
          ) : campaigns.length === 0 ? (
            <Link to="/app/suscripciones" className="btn line slim">Ver planes</Link>
          ) : (
            <button type="button" className="btn line slim" onClick={() => { setTipo("todas"); setBusca(""); }}>Ver todas</button>
          )}
        </section>
      ) : (
        <section className="proyecto-grid">
          {lista.map((item) => {
            const owner = db.users.find((person) => person.id === item.userId);
            const persona = owner?.nombre || user.nombre || "";
            return (
              <article key={item.id} className={menuId === item.id ? "proyecto-card menu-abierto" : "proyecto-card"}>
                <div className="proyecto-shot" style={item.landing?.fondo ? { background: item.landing.fondo } : undefined}>
                  {item.landing?.titulo ? (
                    <div className="proyecto-shot-scale" aria-hidden="true">
                      <Landing
                        landing={item.landing}
                        person={{
                          nombre: persona,
                          instagram: owner?.instagram || "",
                          facebook: owner?.facebook || "",
                          tiktok: owner?.tiktok || "",
                        }}
                        whatsapp={item.whatsapp || owner?.whatsapp || ""}
                      />
                    </div>
                  ) : (
                    <div className="proyecto-shot-empty">
                      <strong>{item.nombre}</strong>
                      <span>La página se arma en el chat</span>
                    </div>
                  )}
                  <em className={item.estado === "activa" ? "activa" : "pendiente"}>
                    {item.estado === "activa" ? "Activa" : "Pausada"}
                  </em>
                  <Link className="proyecto-shot-hit" to={`/app/chat?campana=${item.id}`} aria-label={`Editar ${item.nombre}`} />
                </div>
                <div className="proyecto-meta">
                  <Link to={`/app/chat?campana=${item.id}`}>
                    <strong>{item.nombre}</strong>
                    {user.rol === "admin" && owner ? <small>{owner.nombre}</small> : null}
                    <span>
                      {editado(item.createdAt)}
                      {tokensDeCampana(item) ? ` · ${formatoTokens(tokensDeCampana(item))} tokens` : ""}
                    </span>
                  </Link>
                  <div className="proyecto-menu" ref={menuId === item.id ? menuRef : null}>
                    <button
                      type="button"
                      className="proyecto-gear"
                      aria-label={`Configurar ${item.nombre}`}
                      aria-expanded={menuId === item.id}
                      onClick={() => setMenuId((actual) => (actual === item.id ? "" : item.id))}
                    >
                      <Icon name="settings" size={16} />
                    </button>
                    {menuId === item.id && (
                      <div className="proyecto-drop">
                        <Link to={`/app/chat?campana=${item.id}`} onClick={() => setMenuId("")}>Editar</Link>
                        <button type="button" onClick={() => cambiarEstado(item)}>
                          {item.estado === "pausada" ? "Activar" : "Pausar"}
                        </button>
                        <button type="button" className="peligro" onClick={() => eliminar(item)}>Eliminar</button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
