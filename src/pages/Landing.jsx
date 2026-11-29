function digits(value) {
  return String(value || "").replace(/[^\d]/g, "");
}

export default function Landing({ landing, person, whatsapp, children }) {
  const phone = digits(whatsapp);
  const beneficios = landing.beneficios || [];
  const pasos = landing.pasos || [];
  const imagenes = Array.isArray(landing.imagenes) ? landing.imagenes.filter((item) => item?.url) : [];

  return (
    <article className="landing">
      <header className="landing-top">
        <div>
          <p className="landing-brand">c2-me.app</p>
          <strong>{person.nombre}</strong>
        </div>
        {phone && (
          <a className="btn ghost slim" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
            WhatsApp
          </a>
        )}
      </header>

      <section className="landing-hero">
        {imagenes[0] && <img className="landing-photo" src={imagenes[0].url} alt={imagenes[0].nombre || ""} />}
        {imagenes.length > 1 && (
          <div className="landing-photos">
            {imagenes.slice(1).map((item) => (
              <img key={item.url} src={item.url} alt={item.nombre || ""} />
            ))}
          </div>
        )}
        {landing.kicker && <p className="landing-kicker">{landing.kicker}</p>}
        <h1>{landing.titulo}</h1>
        {landing.subtitulo && <p className="landing-lead">{landing.subtitulo}</p>}
        <a className="btn primary landing-cta" href="#contacto">
          {landing.cta || "Quiero que me contacten"}
        </a>
      </section>

      {beneficios.length > 0 && (
        <section className="landing-block">
          <h2>Qué incluye</h2>
          <div className="landing-grid">
            {beneficios.map((item, index) => (
              <article className="landing-point" key={`${item.titulo}-${index}`}>
                <b>{String(index + 1).padStart(2, "0")}</b>
                <strong>{item.titulo}</strong>
                {item.texto && <p>{item.texto}</p>}
              </article>
            ))}
          </div>
        </section>
      )}

      {pasos.length > 0 && (
        <section className="landing-block">
          <h2>Cómo sigue</h2>
          <ol className="landing-steps">
            {pasos.map((item, index) => (
              <li key={`${item.titulo}-${index}`}>
                <strong>{item.titulo}</strong>
                {item.texto && <span>{item.texto}</span>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {landing.prueba && <p className="landing-proof">{landing.prueba}</p>}

      <section className="landing-form" id="contacto">
        <h2>Deja tus datos</h2>
        <p className="muted">{person.nombre.split(" ")[0]} te escribe por WhatsApp.</p>
        {children}
      </section>
    </article>
  );
}
