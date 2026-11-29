import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useStore } from "./store";
import { IdiomaProvider, useI18n } from "./i18n";
import Shell from "./shell";
import Login from "./pages/Login";

const Home = lazy(() => import("./pages/Home"));
const Campaigns = lazy(() => import("./pages/Campaigns"));
const CampaignForm = lazy(() => import("./pages/CampaignForm"));
const Leads = lazy(() => import("./pages/Leads"));
const LeadDetail = lazy(() => import("./pages/LeadDetail"));
const CardEditor = lazy(() => import("./pages/CardEditor"));
const More = lazy(() => import("./pages/More"));
const Academy = lazy(() => import("./pages/Academy"));
const Users = lazy(() => import("./pages/Users"));
const Reportes = lazy(() => import("./pages/Reportes"));
const Integraciones = lazy(() => import("./pages/Integraciones"));
const Chat = lazy(() => import("./pages/Chat"));
const PublicPage = lazy(() => import("./pages/PublicPage"));
const Pipeline = lazy(() => import("./pages/Pipeline"));
const Conversaciones = lazy(() => import("./pages/Conversaciones"));
const Calendarios = lazy(() => import("./pages/Calendarios"));
const Pagos = lazy(() => import("./pages/Pagos"));
const Suscripciones = lazy(() => import("./pages/Suscripciones"));
const Reputacion = lazy(() => import("./pages/Reputacion"));
const Automatizacion = lazy(() => import("./pages/Automatizacion"));
const Medios = lazy(() => import("./pages/Medios"));
const Launchpad = lazy(() => import("./pages/Launchpad"));
const Notificaciones = lazy(() => import("./pages/Notificaciones"));
const Documentos = lazy(() => import("./pages/Documentos"));
const Liderazgo = lazy(() => import("./pages/Liderazgo"));
const pantalla = (nombre) => lazy(() => import("./pages/Pantallas").then((modulo) => ({ default: modulo[nombre] })));
const Encuestas = pantalla("Encuestas");
const Seguimiento = pantalla("Seguimiento");
const Contacto = pantalla("Contacto");
const Recomienda = pantalla("Recomienda");
const Comentarios = pantalla("Comentarios");

function Cargando() {
  const { t } = useI18n();
  return <div className="boot">{t("cargando")}</div>;
}

function Private({ children }) {
  const { ready, user } = useStore();
  if (!ready) return <Cargando />;
  if (!user) return <Navigate to="/" replace />;
  return (
    <Shell>
      <Suspense fallback={<Cargando />}>{children}</Suspense>
    </Shell>
  );
}

function Guest({ children }) {
  const { ready, user } = useStore();
  if (!ready) return <Cargando />;
  if (user) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <IdiomaProvider>
    <Routes>
      <Route
        path="/"
        element={
          <Guest>
            <Login />
          </Guest>
        }
      />
      <Route
        path="/app"
        element={
          <Private>
            <Home />
          </Private>
        }
      />
      <Route
        path="/app/inicio"
        element={
          <Private>
            <Launchpad />
          </Private>
        }
      />
      <Route
        path="/app/campanas"
        element={
          <Private>
            <Campaigns />
          </Private>
        }
      />
      <Route
        path="/app/campanas/nueva"
        element={
          <Private>
            <CampaignForm />
          </Private>
        }
      />
      <Route
        path="/app/campanas/:id"
        element={
          <Private>
            <CampaignForm />
          </Private>
        }
      />
      <Route
        path="/app/leads"
        element={
          <Private>
            <Leads />
          </Private>
        }
      />
      <Route
        path="/app/leads/:id"
        element={
          <Private>
            <LeadDetail />
          </Private>
        }
      />
      <Route
        path="/app/datos"
        element={
          <Private>
            <CardEditor />
          </Private>
        }
      />
      <Route path="/app/tarjeta" element={<Navigate to="/app/datos" replace />} />
      <Route
        path="/app/reportes"
        element={
          <Private>
            <Reportes />
          </Private>
        }
      />
      <Route
        path="/app/integraciones"
        element={
          <Private>
            <Integraciones />
          </Private>
        }
      />
      <Route
        path="/app/chat"
        element={
          <Private>
            <Chat />
          </Private>
        }
      />
      <Route path="/app/conversaciones" element={<Private><Conversaciones /></Private>} />
      <Route path="/app/calendarios" element={<Private><Calendarios /></Private>} />
      <Route path="/app/clientes-potenciales" element={<Private><Pipeline /></Private>} />
      <Route path="/app/pagos" element={<Private><Pagos /></Private>} />
      <Route path="/app/automatizacion" element={<Private><Automatizacion /></Private>} />
      <Route path="/app/suscripciones" element={<Private><Suscripciones /></Private>} />
      <Route path="/app/multimedia" element={<Private><Medios /></Private>} />
      <Route path="/app/reputacion" element={<Private><Reputacion /></Private>} />
      <Route path="/app/oportunidades" element={<Navigate to="/app/clientes-potenciales" replace />} />
      <Route
        path="/app/mas"
        element={
          <Private>
            <More />
          </Private>
        }
      />
      <Route
        path="/app/academia"
        element={
          <Private>
            <Academy />
          </Private>
        }
      />
      <Route
        path="/app/usuarios"
        element={
          <Private>
            <Users />
          </Private>
        }
      />
      <Route path="/app/avisos" element={<Private><Notificaciones /></Private>} />
      <Route path="/app/documentos" element={<Private><Documentos /></Private>} />
      <Route path="/app/liderazgo" element={<Private><Liderazgo /></Private>} />
      <Route path="/app/encuestas" element={<Private><Encuestas /></Private>} />
      <Route path="/app/seguimiento" element={<Private><Seguimiento /></Private>} />
      <Route path="/app/pixels" element={<Navigate to="/app/seguimiento" replace />} />
      <Route path="/app/clarity" element={<Navigate to="/app/seguimiento" replace />} />
      <Route path="/app/brevo" element={<Navigate to="/app/seguimiento" replace />} />
      <Route path="/app/referidos" element={<Navigate to="/app/reportes" replace />} />
      <Route path="/app/datos-campanas" element={<Navigate to="/app/campanas" replace />} />
      <Route path="/app/contacto" element={<Private><Contacto /></Private>} />
      <Route path="/app/recomienda" element={<Private><Recomienda /></Private>} />
      <Route path="/app/comentarios" element={<Private><Comentarios /></Private>} />
      <Route path="/c/:slug" element={<Suspense fallback={null}><PublicPage /></Suspense>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </IdiomaProvider>
  );
}
