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
          <p className="muted">El precio es mensual e incluye crear y personalizar las landings del plan. El cobro lo activa el administrador.</p>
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
          <article key={plan.name} className={plan.name === user.membresia ? "plan-offer on" : "plan-offer"}>
            <div>
              <h2>{plan.label}</h2>
              <p className="plan-lead">{plan.description}</p>
            </div>
            <p className="plan-price">
              <strong>{plan.amount}</strong>
              {plan.period ? <span>{plan.period}</span> : null}
            </p>
            <span className={plan.name === user.membresia ? "btn primary" : "btn line"}>
              {plan.name === user.membresia ? "Plan actual" : "Lo asigna el administrador"}
            </span>
            <ul className="plan-features">
              {plan.features.map((item) => (
                <li key={item.text} className={item.ok ? "si" : "no"}>
                  <span className="plan-mark" aria-hidden="true">{item.ok ? "✓" : "–"}</span>
                  {item.text}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </div>
  );
}
