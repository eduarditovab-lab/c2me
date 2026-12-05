export const PLANES_INFO = [
  {
    name: "Contact2me Demo",
    label: "Demo",
    description: "Para probar una landing y los cursos de inicio.",
    detail: "15 días. 1 landing. 10 000 tokens. Cursos Basic.",
    price: "Gratis",
    amount: "Gratis",
    period: "15 días",
    landings: 1,
    tokens: 10000,
    features: [
      { ok: true, text: "1 landing" },
      { ok: true, text: "10 000 tokens para crearla y personalizarla" },
      { ok: true, text: "Cursos Basic" },
      { ok: false, text: "Cursos Pro" },
      { ok: false, text: "Cursos Premium" },
    ],
  },
  {
    name: "Contact2me Basic",
    label: "Basic",
    description: "Para quien publica un par de páginas y las va ajustando.",
    detail: "Hasta 2 landings. 20 000 tokens. Cursos Basic.",
    price: "$1/mes",
    amount: "$1",
    period: "/mes",
    landings: 2,
    tokens: 20000,
    features: [
      { ok: true, text: "Hasta 2 landings" },
      { ok: true, text: "20 000 tokens para crearlas y personalizarlas" },
      { ok: true, text: "Cursos Basic" },
      { ok: false, text: "Cursos Pro" },
      { ok: false, text: "Cursos Premium" },
    ],
  },
  {
    name: "Contact2me Pro",
    label: "Pro",
    description: "Para varias campañas activas, con cambios de texto, color y fotos.",
    detail: "Hasta 5 landings. 50 000 tokens. Cursos Basic y Pro.",
    price: "$3/mes",
    amount: "$3",
    period: "/mes",
    landings: 5,
    tokens: 50000,
    features: [
      { ok: true, text: "Hasta 5 landings" },
      { ok: true, text: "50 000 tokens para crearlas y personalizarlas" },
      { ok: true, text: "Cursos Basic y Pro" },
      { ok: false, text: "Cursos Premium" },
    ],
  },
  {
    name: "Contact2me Premium",
    label: "Premium",
    description: "Para quien arma y personaliza hasta 10 landings.",
    detail: "Hasta 10 landings. 100 000 tokens. Todos los cursos.",
    price: "$5/mes",
    amount: "$5",
    period: "/mes",
    landings: 10,
    tokens: 100000,
    features: [
      { ok: true, text: "Hasta 10 landings" },
      { ok: true, text: "100 000 tokens para crearlas y personalizarlas" },
      { ok: true, text: "Todos los cursos" },
    ],
  },
  {
    name: "Equipo",
    label: "Equipo",
    description: "Etiqueta del equipo interno. No es un plan de venta.",
    detail: "Ver y editar a todos depende del rol administrador.",
    price: "Interno",
    amount: "Interno",
    period: "",
    landings: null,
    tokens: null,
    soloAdmin: true,
    features: [
      { ok: true, text: "Uso del equipo" },
      { ok: true, text: "El acceso a todas las cuentas depende del rol" },
    ],
  },
];

export function planesVisibles(user) {
  return PLANES_INFO.filter((plan) => !plan.soloAdmin || user?.rol === "admin");
}

export function topeTokens(user) {
  if (!user || user.rol === "admin") return null;
  const nombre = String(user.membresia || "");
  const plan = PLANES_INFO.find((item) => item.name === nombre || item.label === nombre.replace(/^Contact2me /, ""));
  if (!plan || plan.tokens == null) return null;
  return plan.tokens;
}

export function tokensDeCampana(campaign) {
  return Number(campaign?.landing?.tokens?.gastado ?? campaign?.landing?.tokens?.total ?? 0);
}

export function tokensGastados(campaigns, userId) {
  return (campaigns || [])
    .filter((item) => !userId || item.userId === userId)
    .reduce((suma, item) => suma + tokensDeCampana(item), 0);
}

export function saldoTokens(person, campaigns) {
  const gastado = tokensGastados(campaigns, person?.id);
  const cupo = topeTokens(person);
  return { gastado, cupo, queda: cupo == null ? null : Math.max(0, cupo - gastado) };
}

export function formatoTokens(valor) {
  return Number(valor || 0).toLocaleString("es-CR");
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
