import { useState } from "react";
import { Link } from "react-router-dom";
import { useStore } from "../store";
import { botonWhatsappActivo, guardarBotonWhatsapp } from "../lib/whatsappFlotante";

export default function Launchpad() {
  const { user, db, saveCampaign } = useStore();
  const numero = String(user.whatsapp || "").trim();
  const propias = db.campaigns.filter((item) => item.userId === user.id);
  const yaActivo = botonWhatsappActivo() || propias.some((item) => item.landing?.extras?.whatsappFlotante);
  const [activo, setActivo] = useState(yaActivo);
  const [guardando, setGuardando] = useState(false);

  const cambiar = async (encendido) => {
    if (!numero || guardando) return;
    setGuardando(true);
    guardarBotonWhatsapp(encendido);
    for (const campaign of propias) {
      if (!campaign.landing?.titulo) continue;
      await saveCampaign({
        ...campaign,
        whatsapp: campaign.whatsapp || numero,
        landing: {
          ...campaign.landing,
          extras: { ...(campaign.landing.extras || {}), whatsappFlotante: encendido },
        },
      });
    }
    setActivo(encendido);
    setGuardando(false);
  };

  const items = [
    {
      to: "/app/pagos",
      title: "Pagos",
      text: "Facturas y cobros piden Stripe u otra pasarela.",
      estado: "Falta conectar",
    },
    {
      to: "/app/reputacion",
      title: "Reseñas de Google",
      text: "Ver y pedir reseñas pide el perfil de Google Business.",
      estado: "Falta conectar",
    },
    {
      to: "/app/integraciones",
      title: "Redes",
      text: "Si agregas Facebook, Instagram o TikTok, sus iconos salen en la landing.",
      estado: user.facebook || user.instagram || user.tiktok ? "En la landing" : "Falta el enlace",
    },
    user.rol === "admin"
      ? {
          to: "/app/usuarios",
          title: "Equipo",
          text: "Desde aquí ves las cuentas de la plataforma.",
          estado: "Listo",
        }
      : {
          to: "/app/suscripciones",
          title: "Tu plan",
          text: "Demo, Basic, Pro o Premium. El cobro del plan se conecta después.",
          estado: "Listo",
        },
  ];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Launchpad</h1>
          <p className="muted">Lo que ya puedes usar y lo que falta conectar.</p>
        </div>
      </header>
      <section className="panel stack">
        <div className="panel-head">
          <h2>WhatsApp</h2>
          <em className={numero && activo ? "activa" : "pendiente"}>{numero && activo ? "En la web" : numero ? "Listo para activar" : "Falta el número"}</em>
        </div>
        <p className="muted">
          {numero
            ? `El número ${numero} puede mostrar el botón flotante en tus landings.`
            : "Agrega tu número y después puedes activar el botón flotante en la web."}
        </p>
        {numero ? (
          <label className="check-line">
            <input type="checkbox" checked={activo} disabled={guardando} onChange={(event) => cambiar(event.target.checked)} />
            Mostrar el botón flotante de WhatsApp
          </label>
        ) : (
          <Link to="/app/datos" className="btn line slim">Agregar número</Link>
        )}
      </section>
      <section className="sheet">
        {items.map((item) => (
          <Link key={item.title} to={item.to} className="sheet-row launch-row">
            <span>
              <strong>{item.title}</strong>
              <small>{item.text}</small>
            </span>
            <em className={item.estado === "Listo" || item.estado === "En la landing" ? "activa" : "pendiente"}>{item.estado}</em>
          </Link>
        ))}
      </section>
    </div>
  );
}
