import { useStore } from "../store";
import { useI18n } from "../i18n";
import { planesVisibles } from "../lib/planes";

export default function Suscripciones() {
  const { user } = useStore();
  const { t } = useI18n();

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{t("suscripciones")}</h1>
          <p className="muted">El cobro del plan se conecta cuando esté la pasarela. Hasta entonces, el plan lo cambia el administrador.</p>
        </div>
      </header>

      <section className="plan-card">
        <div>
          <p className="eyebrow">{t("membresia")}</p>
          <h2>{String(user.membresia || "").replace("Contact2me ", "")}</h2>
        </div>
      </section>

      <div className="plan-grid">
        {planesVisibles(user).map((plan) => (
          <article key={plan.name} className={plan.name === user.membresia ? "plan on" : "plan"}>
            <strong>{plan.price}</strong>
            <p>{plan.detail}</p>
            <span>{plan.name === user.membresia ? "Plan actual" : "Disponible al conectar pagos"}</span>
          </article>
        ))}
      </div>
    </div>
  );
}
