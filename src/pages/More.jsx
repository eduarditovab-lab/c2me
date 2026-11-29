import { Link, useNavigate } from "react-router-dom";
import { demoDaysLeft, useStore } from "../store";
import { useI18n } from "../i18n";
import { Icon } from "../icons";
import { menuGroups } from "../shell";
import { planesVisibles } from "../lib/planes";

export default function More() {
  const { user, logout } = useStore();
  const { t } = useI18n();
  const navigate = useNavigate();
  const days = demoDaysLeft(user);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <p className="eyebrow">{user.codigo}</p>
          <h1>{user.nombre}</h1>
        </div>
      </header>

      <section className="plan-card">
        <div>
          <p className="eyebrow">{t("membresia")}</p>
          <h2>{user.membresia}</h2>
          {days !== null && <p>{days > 0 ? `Te quedan ${days} días de prueba.` : "Tu prueba ya terminó."}</p>}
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

      {menuGroups(user).map((group) => (
        <section className="stack" key={group.label}>
          <p className="eyebrow">{t(group.label)}</p>
          <div className="menu-list">
            {group.items
              .filter((item) => item.to !== "/app/mas")
              .map((item) => (
                <Link key={item.to} to={item.to}>
                  <Icon name={item.icon} />
                  {t(item.key)}
                </Link>
              ))}
          </div>
        </section>
      ))}

      <div className="menu-list">
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate("/");
          }}
        >
          <Icon name="logout" />
          Salir
        </button>
      </div>
    </div>
  );
}
