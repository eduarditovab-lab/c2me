import { Link } from "react-router-dom";
import { useStore } from "../store";

export default function Launchpad() {
  const { user } = useStore();
  const items = [
    {
      to: "/app/datos",
      title: "WhatsApp",
      text: "El número de la tarjeta se guarda aquí. Enviar mensajes pide la cuenta de Meta.",
      estado: "Falta conectar",
    },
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
      text: "Publicar en Facebook, Instagram o TikTok pide la aplicación de cada red.",
      estado: "Falta conectar",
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
      <section className="sheet">
        {items.map((item) => (
          <Link key={item.title} to={item.to} className="sheet-row launch-row">
            <span>
              <strong>{item.title}</strong>
              <small>{item.text}</small>
            </span>
            <em className={item.estado === "Listo" ? "activa" : "pendiente"}>{item.estado}</em>
          </Link>
        ))}
      </section>
    </div>
  );
}
