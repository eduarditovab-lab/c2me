import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { useI18n } from "../i18n";
import { Icon } from "../icons";
import { campanasPropias, topeCampanas } from "../lib/planes";

function pasosDe(campaign) {
  if (!campaign.landing?.titulo) return 1;
  return 1 + (campaign.landing.pasos?.length || 0);
}

export default function Campaigns() {
  const { user, campaignsFor, db } = useStore();
  const { t } = useI18n();
  const campaigns = campaignsFor(user);
  const tope = topeCampanas(user);
  const usadas = campanasPropias(user, db.campaigns);
  const lleno = tope !== null && usadas >= tope;
  const [tipo, setTipo] = useState("todas");
  const video = campaigns.filter((item) => item.tipo !== "audiencia");
  const lanzamiento = campaigns.filter((item) => item.tipo === "audiencia");
  const lista = tipo === "video" ? video : tipo === "audiencia" ? lanzamiento : campaigns;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{t("sitios")}</h1>
          <p className="muted">
            Páginas para recibir contactos.{tope === null ? ` ${campaigns.length} en esta cuenta.` : ""}
          </p>
        </div>
        {lleno ? (
          <span className="btn primary slim disabled" aria-disabled="true" title={`Tu plan permite ${tope} ${tope === 1 ? "campaña" : "campañas"}.`}>
            <Icon name="plus" size={16} />
            Nuevo
          </span>
        ) : (
          <Link to="/app/campanas/nueva" className="btn primary slim">
            <Icon name="plus" size={16} />
            Nuevo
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

      {lista.length === 0 ? (
        <section className="panel blank">
          <h2>{campaigns.length === 0 ? "Todavía no hay sitios" : "Nada en esta vista"}</h2>
          <p className="muted">
            {campaigns.length === 0
              ? "Crea una página para recibir contactos."
              : "No hay campañas de este tipo."}
          </p>
          {campaigns.length === 0 && !lleno ? (
            <Link to="/app/campanas/nueva" className="btn primary slim">Nueva campaña</Link>
          ) : campaigns.length === 0 ? (
            <Link to="/app/suscripciones" className="btn line slim">Ver planes</Link>
          ) : (
            <button type="button" className="btn line slim" onClick={() => setTipo("todas")}>Ver todas</button>
          )}
        </section>
      ) : (
        <section className="sheet cards">
          <div className="sheet-head cols-4">
            <span>Nombre</span>
            <span>Última actualización</span>
            <span>Pasos</span>
            <span>Estado</span>
          </div>
          {lista.map((item) => {
            const owner = db.users.find((person) => person.id === item.userId);
            return (
              <Link key={item.id} to={`/app/campanas/${item.id}`} className="sheet-row cols-4">
                <span>
                  <strong>{item.nombre}</strong>
                  {user.rol === "admin" && owner ? <small>{owner.nombre}</small> : null}
                </span>
                <span data-label="Actualización">{item.createdAt ? new Date(item.createdAt).toLocaleDateString("es-CR") : "—"}</span>
                <span data-label="Pasos">{pasosDe(item)} {pasosDe(item) === 1 ? "paso" : "pasos"}</span>
                <span data-label="Estado" className={item.estado === "activa" ? "activa" : "pendiente"}>
                  {item.estado === "activa" ? "Activa" : "Pausada"}
                </span>
              </Link>
            );
          })}
        </section>
      )}
    </div>
  );
}
