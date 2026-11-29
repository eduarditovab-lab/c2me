import { Link } from "react-router-dom";
import { useI18n } from "../i18n";
import { LogoApp, REDES } from "../lib/aplicaciones";

export default function Integraciones() {
  const { t } = useI18n();

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{t("medicion")}</p>
          <h1>{t("marketing")}</h1>
        </div>
      </header>
      <section className="panel stack">
        <p className="muted">Pixel, Clarity y Brevo están en una sola pantalla. Aquí no se envía correo.</p>
        <Link to="/app/seguimiento" className="btn line">Pixels, Clarity y Brevo</Link>
      </section>
      <section className="sheet lined">
        {REDES.map((app) => (
          <div key={app.id} className="sheet-row pair">
            <span className="app-line">
              <LogoApp id={app.id} />
              <span>
                <strong>{app.nombre}</strong>
                <small>{app.texto}</small>
              </span>
            </span>
            <em className="pendiente">Falta conectar</em>
          </div>
        ))}
      </section>
    </div>
  );
}
