export const PLANES_INFO = [
  {
    name: "Contact2me Demo",
    detail: "Prueba de 15 días. 1 campaña. Abre los cursos Basic.",
    price: "Demo",
  },
  {
    name: "Contact2me Basic",
    detail: "Sin vencimiento. 2 campañas. Abre los cursos Basic.",
    price: "Basic",
  },
  {
    name: "Contact2me Pro",
    detail: "Sin vencimiento. 5 campañas. Abre los cursos Basic y Pro.",
    price: "Pro",
  },
  {
    name: "Contact2me Premium",
    detail: "Sin vencimiento. 10 campañas. Abre todos los cursos.",
    price: "Premium",
  },
  {
    name: "Equipo",
    detail: "Etiqueta del equipo interno. Ver y editar a todos depende del rol administrador.",
    price: "Equipo",
    soloAdmin: true,
  },
];

export function planesVisibles(user) {
  return PLANES_INFO.filter((plan) => !plan.soloAdmin || user?.rol === "admin");
}

export function topeCampanas(user) {
  if (!user || user.rol === "admin") return null;
  const nombre = String(user.membresia || "");
  if (/premium/i.test(nombre)) return 10;
  if (/pro/i.test(nombre)) return 5;
  if (/basic/i.test(nombre)) return 2;
  if (/demo/i.test(nombre)) return 1;
  return null;
}

export function campanasPropias(user, campaigns) {
  if (!user) return 0;
  return campaigns.filter((item) => item.userId === user.id).length;
}
