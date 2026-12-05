import { useEffect, useState } from "react";
import { embedDe } from "../lib/video";
import { LogoApp } from "../lib/aplicaciones";

function digits(value) {
  return String(value || "").replace(/[^\d]/g, "");
}

function enlaceRed(valor) {
  const texto = String(valor || "").trim();
  if (!texto) return "";
  return /^https?:\/\//i.test(texto) ? texto : `https://${texto}`;
}

function fondoOscuro(color) {
  const hex = String(color || "").replace("#", "");
  if (!/^[\da-f]{3}$|^[\da-f]{6}$/i.test(hex)) return false;
  const full = hex.length === 3 ? hex.split("").map((item) => item + item).join("") : hex;
  const valor = Number.parseInt(full, 16);
  const rojo = (valor >> 16) & 255;
  const verde = (valor >> 8) & 255;
  const azul = valor & 255;
  return (rojo * 299 + verde * 587 + azul * 114) / 1000 < 160;
}

export function fondoPagina(landing) {
  const degradado = String(landing?.extras?.degradado || "");
  const partes = degradado.match(/^(#[\da-f]{3}|#[\da-f]{6})\s*,\s*(#[\da-f]{3}|#[\da-f]{6})$/i);
  if (partes) return `linear-gradient(160deg, ${partes[1]}, ${partes[2]})`;
  return landing?.fondo || "";
}

function estrellas(cantidad) {
  const total = Math.max(1, Math.min(5, Number(cantidad) || 5));
  return "★★★★★".slice(0, total);
}

function Contador({ valor }) {
  const destino = Number(String(valor || "").replace(/[^\d]/g, "")) || 0;
  const sufijo = String(valor || "").replace(/[\d\s.,]/g, "");
  const [numero, setNumero] = useState(0);
  useEffect(() => {
    if (!destino) return undefined;
    const paso = Math.max(1, Math.round(destino / 24));
    const id = window.setInterval(() => {
      setNumero((actual) => (actual + paso >= destino ? destino : actual + paso));
    }, 40);
    return () => window.clearInterval(id);
  }, [destino]);
  if (!destino) return valor;
  return <>{numero.toLocaleString("es-CR")}{sufijo}</>;
}

function CuentaAtras({ hasta }) {
  const meta = new Date(hasta).getTime();
  const [ahora, setAhora] = useState(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  if (!Number.isFinite(meta)) return null;
  const resta = Math.max(0, meta - ahora);
  const partes = [
    Math.floor(resta / 86400000),
    Math.floor(resta / 3600000) % 24,
    Math.floor(resta / 60000) % 60,
    Math.floor(resta / 1000) % 60,
  ];
  return (
    <p className="landing-count" aria-label="Cuenta regresiva">
      {partes.map((item, index) => (
        <span key={["días", "horas", "min", "seg"][index]}>
          <strong>{String(item).padStart(2, "0")}</strong>
          {["días", "horas", "min", "seg"][index]}
        </span>
      ))}
    </p>
  );
}

export default function Landing({ landing, person, whatsapp, children }) {
  const extras = landing.extras || {};
  const phone = digits(whatsapp);
  const beneficios = landing.beneficios || [];
  const pasos = landing.pasos || [];
  const imagenes = Array.isArray(landing.imagenes) ? landing.imagenes.filter((item) => item?.url) : [];
  const hero = imagenes[0];
  const extrasFotos = imagenes.slice(1);
  const testimonios = Array.isArray(extras.testimonios) ? extras.testimonios : [];
  const logos = Array.isArray(extras.logos) ? extras.logos : [];
  const faq = Array.isArray(extras.faq) ? extras.faq : [];
  const precios = Array.isArray(extras.precios) ? extras.precios : [];
  const estadisticas = Array.isArray(extras.estadisticas) ? extras.estadisticas : [];
  const badges = Array.isArray(extras.badges) ? extras.badges : [];
  const fondo = fondoPagina(landing);
  const [menu, setMenu] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [oscuroManual, setOscuroManual] = useState(false);
  const [oferta, setOferta] = useState(extras.oferta || "");
  const [cookies, setCookies] = useState("");
  const video = embedDe(extras.video);
  const modo = extras.hero || (landing.banner && hero ? "ancho" : hero ? "columnas" : "solo");
  const oscuro = oscuroManual || fondoOscuro(landing.fondo);
  const enlaces = [
    ["#inicio", "Inicio"],
    beneficios.length ? ["#beneficios", "Beneficios"] : null,
    pasos.length ? ["#pasos", "Pasos"] : null,
    precios.length ? ["#precios", "Precios"] : null,
    faq.length ? ["#faq", "Preguntas"] : null,
    ["#contacto", "Contacto"],
  ].filter(Boolean);
  const redes = [
    ["instagram", person?.instagram],
    ["facebook", person?.facebook],
    ["tiktok", person?.tiktok],
  ].filter(([, valor]) => enlaceRed(valor));

  useEffect(() => {
    setOferta(extras.oferta || "");
  }, [extras.oferta]);

  useEffect(() => {
    if (!extras.navFija) return undefined;
    const alScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, [extras.navFija]);

  const aceptarCookies = (valor) => {
    setCookies(valor);
    try {
      localStorage.setItem("c2m-cookies", valor);
      window.dispatchEvent(new Event("c2m-cookies"));
    } catch {
      /* la vista previa puede bloquear el almacenamiento */
    }
  };

  const cta = (landing.cta || "Quiero que me contacten");
  const repetir = extras.ctaRepetido ? <p className="landing-repeat"><a className="btn primary landing-cta" href="#contacto">{cta}</a></p> : null;

  return (
    <article
      className={[
        "landing",
        oscuro ? "tono-oscuro" : "",
        extras.impacto ? "impacto" : "",
        extras.minimalista ? "minimal" : "",
        extras.animacion ? "animada" : "",
        extras.fuente && extras.fuente !== "moderna" ? `fuente-${extras.fuente}` : "",
      ].filter(Boolean).join(" ")}
      style={fondo ? { background: fondo } : undefined}
    >
      {oferta && (
        <p className="landing-offer">
          <span>{oferta}</span>
          <button type="button" onClick={() => setOferta("")} aria-label="Cerrar oferta">×</button>
        </p>
      )}
      <header className={extras.navFija ? `landing-nav fija${scrolled ? " scrolled" : ""}${menu ? " open" : ""}` : "landing-nav"}>
        <div>
          <p className="landing-brand">c2-me.app</p>
          <strong>{person.nombre}</strong>
        </div>
        {extras.navFija && (
          <button type="button" className="landing-burger" aria-label="Menú" onClick={() => setMenu((valor) => !valor)}>
            <span />
            <span />
            <span />
          </button>
        )}
        <nav>
          {extras.navFija && enlaces.map(([href, etiqueta]) => (
            <a key={href} href={href} onClick={() => setMenu(false)}>{etiqueta}</a>
          ))}
          {redes.map(([id, valor]) => (
            <a key={id} className="landing-social" href={enlaceRed(valor)} target="_blank" rel="noreferrer" aria-label={id}>
              <LogoApp id={id} />
            </a>
          ))}
          {phone && (
            <a className="btn line slim" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp</a>
          )}
          {extras.oscuroToggle && (
            <button type="button" className="btn line slim" onClick={() => setOscuroManual((valor) => !valor)}>
              {oscuro ? "Claro" : "Oscuro"}
            </button>
          )}
        </nav>
      </header>

      <section
        id="inicio"
        className={modo === "columnas" && hero ? "landing-hero" : modo === "completo" || modo === "imagen" || modo === "video" ? "landing-hero solo landing-hero-full" : "landing-hero solo"}
        style={modo === "imagen" && hero ? { backgroundImage: `url(${hero.url})` } : undefined}
      >
        {(modo === "imagen" && extras.overlay) || modo === "video" ? <div className="landing-overlay" /> : null}
        {modo === "video" && video && (
          <iframe className="landing-video" src={`${video}?autoplay=1&mute=1&loop=1&background=1`} title="" allow="autoplay" />
        )}
        {modo === "ancho" && hero && (
          <figure className="landing-banner">
            <img src={hero.url} alt="" />
          </figure>
        )}
        <div className="landing-hero-copy">
          {landing.kicker && <p className="landing-kicker">{landing.kicker}</p>}
          <h1>{landing.titulo}</h1>
          {landing.subtitulo && <p className={extras.impacto ? "landing-lead escribe" : "landing-lead"}>{landing.subtitulo}</p>}
          {extras.countdown && <CuentaAtras hasta={extras.countdown} />}
          <a className="btn primary landing-cta" href="#contacto">{cta}</a>
          {badges.length > 0 && (
            <ul className="landing-badges">
              {badges.map((item) => <li key={item}>{item}</li>)}
            </ul>
          )}
        </div>
        {modo === "columnas" && hero && (
          <figure className="landing-hero-figure">
            <img src={hero.url} alt="" />
          </figure>
        )}
      </section>

      {logos.length > 0 && (
        <div className="landing-logos" aria-label="Marcas">
          <div>{[...logos, ...logos].map((item, index) => <span key={`${item}-${index}`}>{item}</span>)}</div>
        </div>
      )}

      {beneficios.length > 0 && (
        <section className="landing-block" id="beneficios">
          <p className="landing-kicker">La página</p>
          <h2>Qué incluye</h2>
          <div className={extras.zigzag ? "landing-zigzag" : "landing-grid"}>
            {beneficios.map((item, index) => (
              <article className="landing-point" key={`${item.titulo}-${index}`}>
                {extrasFotos[index] ? <img src={extrasFotos[index].url} alt="" loading="lazy" /> : <b>{String(index + 1).padStart(2, "0")}</b>}
                <strong>{item.titulo}</strong>
                {item.texto && <p>{item.texto}</p>}
              </article>
            ))}
          </div>
          {repetir}
        </section>
      )}

      {pasos.length > 0 && (
        <section className="landing-block" id="pasos">
          <p className="landing-kicker">El recorrido</p>
          <h2>Cómo sigue</h2>
          <ol className="landing-steps">
            {pasos.map((item, index) => (
              <li key={`${item.titulo}-${index}`}>
                <em>{index + 1}</em>
                <strong>{item.titulo}</strong>
                {item.texto && <span>{item.texto}</span>}
              </li>
            ))}
          </ol>
          {repetir}
        </section>
      )}

      {estadisticas.length > 0 && (
        <section className="landing-stats">
          {estadisticas.map((item) => (
            <p key={item.etiqueta}>
              <strong><Contador valor={item.numero} /></strong>
              <span>{item.etiqueta}</span>
            </p>
          ))}
        </section>
      )}

      {extras.sobre?.titulo && (
        <section className="landing-about" id="nosotros">
          {hero && <img src={hero.url} alt="" loading="lazy" />}
          <div>
            <p className="landing-kicker">Sobre nosotros</p>
            <h2>{extras.sobre.titulo}</h2>
            {extras.sobre.texto && <p>{extras.sobre.texto}</p>}
          </div>
        </section>
      )}

      {extras.galeria && imagenes.length > 0 && (
        <section className="landing-mosaic" aria-label="Galería">
          {imagenes.map((item) => <img key={item.url} src={item.url} alt="" loading="lazy" />)}
        </section>
      )}

      {testimonios.length > 0 && (
        <section className="landing-block" id="testimonios">
          <p className="landing-kicker">Voces</p>
          <h2>Testimonios</h2>
          <div className="landing-grid">
            {testimonios.map((item) => (
              <article className="landing-point" key={`${item.nombre}-${item.texto}`}>
                <b aria-hidden="true">{(item.nombre || "?").slice(0, 1)}</b>
                <span className="landing-stars">{estrellas(item.estrellas)}</span>
                {item.texto && <p>{item.texto}</p>}
                <strong>{item.nombre}</strong>
              </article>
            ))}
          </div>
        </section>
      )}

      {precios.length > 0 && (
        <section className="landing-block" id="precios">
          <p className="landing-kicker">Planes</p>
          <h2>Precios</h2>
          <div className="landing-prices">
            {precios.map((item) => (
              <article key={item.nombre} className={item.destacado ? "landing-price on" : "landing-price"}>
                <strong>{item.nombre}</strong>
                <b>{item.precio}</b>
                {item.detalle && <p>{item.detalle}</p>}
                <a className="btn primary" href="#contacto">{cta}</a>
              </article>
            ))}
          </div>
        </section>
      )}

      {faq.length > 0 && (
        <section className="landing-block" id="faq">
          <p className="landing-kicker">Dudas</p>
          <h2>Preguntas frecuentes</h2>
          <div className="landing-faq">
            {faq.map((item) => (
              <details key={item.pregunta}>
                <summary>{item.pregunta}</summary>
                <p>{item.respuesta}</p>
              </details>
            ))}
          </div>
        </section>
      )}

      {landing.prueba && <blockquote className="landing-proof">{landing.prueba}</blockquote>}

      {extras.franja && (
        <p className="landing-band">
          <span>{extras.franja}</span>
          <a className="btn primary" href="#contacto">{cta}</a>
        </p>
      )}

      <section className="landing-close" id="contacto">
        <div>
          <p className="landing-kicker">El siguiente paso</p>
          <h2>Deja tus datos</h2>
          <p className="muted">{(person.nombre || "El equipo").split(" ")[0]} te escribe por WhatsApp.</p>
        </div>
        <div className="landing-form">{children}</div>
      </section>

      {(landing.footer || extras.footerColumnas || extras.mapa || extras.legales || extras.newsletter || extras.copyright || extras.redes) && (
        <footer className={extras.footerColumnas ? "landing-footer columnas" : "landing-footer"} id="pie">
          <div>
            <strong>{person.nombre}</strong>
            {landing.footer && <p>{landing.footer}</p>}
            {extras.redes && <p>{extras.redes}</p>}
            {extras.newsletter && <a href="#contacto">Suscribirme</a>}
          </div>
          {extras.footerColumnas && (
            <div>
              <strong>En esta página</strong>
              {enlaces.map(([href, etiqueta]) => <a key={href} href={href}>{etiqueta}</a>)}
            </div>
          )}
          {(phone || extras.mapa) && (
            <div>
              <strong>Contacto</strong>
              {phone && <a href={`https://wa.me/${phone}`}>WhatsApp</a>}
              {extras.mapa && <p>{extras.mapa}</p>}
            </div>
          )}
          {extras.legales && (
            <div>
              <strong>Legal</strong>
              <a href="#privacidad">Privacidad</a>
              <a href="#aviso">Aviso</a>
              <a href="#cookies">Cookies</a>
              <p id="privacidad">Usamos los datos solo para responderte.</p>
              <p id="aviso">La oferta y los plazos los confirma quien publica esta página.</p>
              <p id="cookies">Las cookies de medición se activan si las aceptas.</p>
            </div>
          )}
          {extras.mapa && (
            <iframe
              className="landing-map"
              title="Mapa"
              loading="lazy"
              src={`https://maps.google.com/maps?q=${encodeURIComponent(extras.mapa)}&output=embed`}
            />
          )}
          {extras.copyright && <p className="landing-copy">{extras.copyright}</p>}
        </footer>
      )}

      {(extras.whatsappFlotante && phone) || extras.volverArriba ? (
        <div className="landing-dock">
          {extras.volverArriba && <a className="landing-top" href="#inicio">Arriba</a>}
          {extras.whatsappFlotante && phone && (
            <a className="landing-wa" href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp</a>
          )}
        </div>
      ) : null}

      {extras.cookies && !cookies && (
        <div className="landing-cookies">
          <p>Esta página puede medir visitas. Tú decides.</p>
          <button type="button" className="btn line slim" onClick={() => aceptarCookies("no")}>Rechazar</button>
          <button type="button" className="btn primary slim" onClick={() => aceptarCookies("si")}>Aceptar</button>
        </div>
      )}
    </article>
  );
}
