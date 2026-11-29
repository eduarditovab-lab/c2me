import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { useStore } from "../store";
import PhoneCard from "./PhoneCard";
import Landing from "./Landing";
import { embedDe } from "../lib/video";

function PaginasPublicas({ paginas, tipo }) {
  if (!paginas) return null;
  const orden = tipo === "audiencia"
    ? [["bienvenida", "Bienvenida"], ["agradecimiento", "Agradecimiento"]]
    : [["bienvenida", "Bienvenida"], ["producto", "Producto"], ["negocio", "Negocio"]];
  const bloques = orden
    .map(([clave, etiqueta]) => {
      const pagina = paginas[clave];
      if (!pagina) return null;
      const servicios = String(pagina.servicios || "").split("\n").map((item) => item.trim()).filter(Boolean);
      const extras = clave === "producto"
        ? [pagina.revelacion1, pagina.revelacion2, pagina.revelacion3, pagina.graciasVideo]
        : clave === "negocio"
          ? [pagina.exito1, pagina.exito2, pagina.exito3, pagina.graciasVideo]
          : [];
      const tiene = pagina.titulo || pagina.subtitulo || pagina.videoUrl || pagina.imagenBanner || pagina.imagenIzquierda || pagina.imagenDerecha || servicios.length || extras.some(Boolean);
      if (!tiene) return null;
      const src = embedDe(pagina.videoUrl);
      const fotos = [pagina.imagenBanner, pagina.imagenIzquierda, pagina.imagenDerecha].filter(Boolean);
      return (
        <section className="panel stack" key={clave}>
          <p className="eyebrow">{etiqueta}</p>
          {pagina.titulo && <h2>{pagina.titulo}</h2>}
          {pagina.subtitulo && <p>{pagina.subtitulo}</p>}
          {fotos.length > 0 && (
            <div className="landing-photos">
              {fotos.map((url) => (
                <img key={url} src={url} alt="" />
              ))}
            </div>
          )}
          {src && <iframe className="home-video" src={src} title={pagina.titulo || etiqueta} allowFullScreen />}
          {servicios.length > 0 && (
            <ul>
              {servicios.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {extras.filter(Boolean).map((item) => {
            const video = embedDe(item);
            return video ? <iframe key={item} className="home-video" src={video} title="" allowFullScreen /> : null;
          })}
          {pagina.boton && pagina.botonUrl && (
            <a className="btn primary landing-cta" href={pagina.botonUrl}>{pagina.boton}</a>
          )}
        </section>
      );
    })
    .filter(Boolean);
  if (!bloques.length) return null;
  return <div className="public-sections">{bloques}</div>;
}

export default function PublicPage() {
  const { slug } = useParams();
  const { addLead } = useStore();
  const [page, setPage] = useState(null);
  const [status, setStatus] = useState("loading");
  const [form, setForm] = useState({ nombre: "", correo: "", telefono: "" });
  const [respuestas, setRespuestas] = useState({});
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setStatus("loading");
    setDone(false);
    supabase.rpc("pagina_publica", { p_slug: slug }).then(({ data, error: rpcError }) => {
      if (!active) return;
      if (rpcError || !data?.person) {
        setPage(null);
        setStatus("missing");
        return;
      }
      setPage(data);
      setStatus("ready");
    });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    const campaignId = page?.campaign?.id;
    if (!campaignId) return;
    const key = `c2m-visit-${campaignId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    supabase.rpc("sumar_visita", { p_id: campaignId });
  }, [page]);

  useEffect(() => {
    const pixel = String(page?.campaign?.pixel || page?.person?.pixel || "").replace(/\D/g, "");
    if (pixel.length >= 5 && !document.getElementById("c2m-pixel")) {
      const script = document.createElement("script");
      script.id = "c2m-pixel";
      script.text = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixel}');fbq('track','PageView');`;
      document.head.appendChild(script);
    }
    const clarity = String(page?.campaign?.clarity || "").replace(/[^a-zA-Z0-9]/g, "");
    if (clarity.length >= 4 && !document.getElementById("c2m-clarity")) {
      const script = document.createElement("script");
      script.id = "c2m-clarity";
      script.text = `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)})(window, document, "clarity", "script", "${clarity}");`;
      document.head.appendChild(script);
    }
  }, [page]);

  if (status === "loading") {
    return (
      <div className="public missing">
        <h1>Cargando…</h1>
      </div>
    );
  }

  if (status === "missing" || !page?.person) {
    return (
      <div className="public missing">
        <h1>Este enlace no existe</h1>
        <Link to="/">Ir a c2-me.app</Link>
      </div>
    );
  }

  const { person, campaign } = page;
  const landing = campaign?.landing;
  const encuesta = Array.isArray(campaign?.encuesta) ? campaign.encuesta.filter((item) => item?.texto) : [];
  const profile = campaign
    ? { ...person, titular: campaign.titular || person.titular, whatsapp: campaign.whatsapp || person.whatsapp }
    : person;

  const submit = async (event) => {
    event.preventDefault();
    if (!form.nombre.trim() || !form.correo.trim() || !form.telefono.trim()) {
      setError("Completa nombre, correo y teléfono.");
      return;
    }
    if (!campaign) {
      setError("Esta tarjeta todavía no tiene una campaña activa.");
      return;
    }
    const contestadas = {};
    encuesta.forEach((pregunta) => {
      const valor = String(respuestas[pregunta.id] || "").trim();
      if (valor) contestadas[pregunta.texto] = valor.slice(0, 1000);
    });
    const result = await addLead({
      campaignId: campaign.id,
      nombre: form.nombre.trim(),
      correo: form.correo.trim(),
      telefono: form.telefono.trim(),
      respuestas: contestadas,
    });
    if (!result.ok) {
      setError("No se pudo enviar. Intenta de nuevo.");
      return;
    }
    setError("");
    setDone(true);
  };

  const formulario = done ? (
    <div className="thanks">
      <strong>Listo, {form.nombre.split(" ")[0]}.</strong>
      <p>{person.nombre.split(" ")[0]} ya tiene tus datos.</p>
    </div>
  ) : (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        <span>Nombre</span>
        <input value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} />
      </label>
      <label className="field">
        <span>Correo</span>
        <input
          type="email"
          value={form.correo}
          onChange={(event) => setForm({ ...form, correo: event.target.value })}
        />
      </label>
      <label className="field">
        <span>Teléfono</span>
        <input
          inputMode="tel"
          value={form.telefono}
          onChange={(event) => setForm({ ...form, telefono: event.target.value })}
        />
      </label>
      {encuesta.map((pregunta) => {
        const valor = respuestas[pregunta.id] || "";
        const poner = (nuevo) => setRespuestas((prev) => ({ ...prev, [pregunta.id]: nuevo }));
        const opciones = pregunta.tipo === "sino"
          ? ["Sí", "No"]
          : String(pregunta.opciones || "").split(",").map((item) => item.trim()).filter(Boolean);
        if (pregunta.tipo === "sino" || pregunta.tipo === "opciones") {
          return (
            <fieldset className="field survey-choice" key={pregunta.id}>
              <legend>{pregunta.texto}</legend>
              <div className="survey-options">
                {opciones.map((opcion) => (
                  <label key={opcion} className={valor === opcion ? "on" : ""}>
                    <input
                      type="radio"
                      name={pregunta.id}
                      value={opcion}
                      checked={valor === opcion}
                      onChange={() => poner(opcion)}
                    />
                    {opcion}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        }
        return (
          <label className="field" key={pregunta.id}>
            <span>{pregunta.texto}</span>
            <input value={valor} maxLength={1000} onChange={(event) => poner(event.target.value)} />
          </label>
        );
      })}
      {error && <p className="form-error">{error}</p>}
      {campaign?.estado === "pausada" && <p className="form-error">Esta campaña está en pausa.</p>}
      <button className="btn primary" type="submit" disabled={campaign?.estado === "pausada"}>
        {landing?.cta || "Quiero que me contacten"}
      </button>
    </form>
  );

  if (landing?.titulo) {
    return (
      <div className="public with-landing">
        <div className="public-wrap">
          <Landing landing={landing} person={person} whatsapp={profile.whatsapp}>
            {formulario}
          </Landing>
          <PaginasPublicas paginas={campaign?.landing?.paginas} tipo={campaign?.tipo} />
        </div>
      </div>
    );
  }

  return (
    <div className="public">
      <div className="public-wrap">
        <PhoneCard person={profile}>
          {campaign && !landing?.titulo && <p className="campaign-note">{campaign.mensaje}</p>}
          {formulario}
        </PhoneCard>
        <PaginasPublicas paginas={campaign?.landing?.paginas} tipo={campaign?.tipo} />
      </div>
    </div>
  );
}
