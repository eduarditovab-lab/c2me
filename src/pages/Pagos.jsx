import { useI18n } from "../i18n";

export default function Pagos() {
  const { t } = useI18n();

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>{t("pagos")}</h1>
          <p className="muted">Cobrar pide Stripe u otra pasarela. Todavía no hay facturas.</p>
        </div>
      </header>
      <section className="sheet">
        <div className="sheet-head cols-4">
          <span>Número</span>
          <span>Contacto</span>
          <span>Monto</span>
          <span>Estado</span>
        </div>
        <p className="sheet-empty">No hay facturas.</p>
      </section>
    </div>
  );
}
