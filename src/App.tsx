import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useLocation, useNavigationType, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useEffect, useLayoutEffect, Suspense, lazy } from 'react';
import { MainLayout } from './layouts/MainLayout';
import { YaEsta } from './components/layout/YaEsta';
import { useAutoUpdate } from './hooks/useAutoUpdate';
import { THEME_KEY, applyTheme } from './hooks/useTheme';
import { RUTAS_WEB } from './config/web';
import { aDonde, deDireccion } from './lib/frase';
import { INICIO } from './components/layout/destinos';
import { MotionConfig } from 'framer-motion';
import { Loader2 } from 'lucide-react';

// Apply saved theme before first render to prevent flash
function ThemeInit() {
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch { /* sin almacenamiento */ }
    applyTheme(saved === 'dark' ? 'dark' : 'light');
  }, []);
  return null;
}
import { Toaster } from 'sonner';
import AvisoPruebas from './components/AvisoPruebas';
import DirectoEnVivo from './components/cancionero/DirectoEnVivo';
import AvisosEnMarcha from './components/avisos/AvisosEnMarcha';
import { fichas } from './lib/fichas';

// Lazy Imports
const Entrada = lazy(() => import('./components/entrar/Entrada'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const NotFound = lazy(() => import('./pages/NotFound'));
const MisBolos = lazy(() => import('./pages/misbolos/MisBolos'));
const MiBolo = lazy(() => import('./pages/misbolos/MiBolo'));
const Inicio = lazy(() => import('./pages/inicio/Inicio'));
const Mercado = lazy(() => import('./pages/mercado/Mercado'));
const Bolos = lazy(() => import('./pages/mercado/Bolos'));
const SeBusca = lazy(() => import('./pages/mercado/SeBusca'));
const Categoria = lazy(() => import('./pages/explorar/Categoria'));
const Buscar = lazy(() => import('./pages/explorar/Buscar'));
const Feed = lazy(() => import('./pages/feed/Feed'));
const FichaBolo = lazy(fichas.bolo);
const Colgar = lazy(() => import('./pages/colgar/Colgar'));
const Messages = lazy(() => import('./pages/messages/Messages'));
const FichaAnuncio = lazy(fichas.anuncio);
const FichaPersona = lazy(fichas.persona);
const Profile = lazy(() => import('./pages/profile/Profile'));
const Onboarding = lazy(() => import('./pages/onboarding/Onboarding'));
const Reels = lazy(() => import('./pages/reels/Reels'));
const Rodrigo = lazy(() => import('./pages/rodrigo/Rodrigo'));
const Cancionero = lazy(() => import('./pages/cancionero/Cancionero'));
const EditarCancion = lazy(() => import('./pages/cancionero/EditarCancion'));
const LeerCancion = lazy(() => import('./pages/cancionero/LeerCancion'));
const Repertorio = lazy(() => import('./pages/cancionero/Repertorio'));
const TocarRepertorio = lazy(() => import('./pages/cancionero/TocarRepertorio'));
const SacarAcordes = lazy(() => import('./pages/cancionero/SacarAcordes'));
const Grupo = lazy(() => import('./pages/cancionero/Grupo'));
const BoloGrupo = lazy(() => import('./pages/cancionero/BoloGrupo'));
const Taller = lazy(() => import('./pages/Taller'));
const SpotifyVuelta = lazy(() => import('./pages/cancionero/SpotifyVuelta'));
const BoloEditar = lazy(() => import('./pages/cancionero/Bolo'));
// Musikeers cerca: Leaflet solo se descarga al abrir el mapa
const Mapa = lazy(() => import('./pages/mapa/Mapa'));

// Legal pages (public, no layout)
const LegalNotice = lazy(() => import('./pages/legal/LegalNotice'));
const PrivacyPolicy = lazy(() => import('./pages/legal/PrivacyPolicy'));
const TermsOfService = lazy(() => import('./pages/legal/TermsOfService'));
const CookiePolicy = lazy(() => import('./pages/legal/CookiePolicy'));
const AvisosDerechos = lazy(() => import('./pages/legal/AvisosDerechos'));

const CookieBanner = lazy(() => import('./components/CookieBanner'));
const VisorDiagramas = lazy(() => import('./components/cancionero/VisorDiagramas'));
const Analytics = lazy(() => import('./components/Analytics'));

// Tu ficha, tu calendario y los ajustes
const MiFicha = lazy(() => import('./pages/panel/MiFicha'));
const MiCalendario = lazy(() => import('./pages/panel/MiCalendario'));
const Ajustes = lazy(() => import('./pages/panel/Ajustes'));

// Guard: Requires Auth only (for Onboarding)
const RequireAuthSimple = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="min-h-[50vh]" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
};

// Guard: Requires Auth + Onboarding Completed (para ACCIONES: publicar, mensajes, perfil propio).
// Se anida dentro de MainLayout, así que solo renderiza el Outlet.
const RequireAuthCompleted = () => {
  const { user, userProfile, loading, profileLoading } = useAuth();
  const location = useLocation();

  if (loading || profileLoading) return <div className="h-full min-h-[60vh] w-full flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-foreground/45" aria-label="Cargando" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;

  if (!userProfile || !userProfile.onboardingCompleted) {
    return <Navigate to="/onboarding" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
};

// Tu ficha: una por lo que haces. /panel abre la de tu modo
const TU_FICHA: Record<string, string> = { organizer: '/panel/perfil-organizador', provider: '/panel/perfil-tecnico' };
const PanelGateway = () => {
  const { userProfile } = useAuth();
  return <Navigate to={TU_FICHA[userProfile?.primaryMode ?? ''] ?? '/panel/perfil'} replace />;
};

// Las direcciones que tuvo esto antes (/muro/bajista?donde=Girona, /discover, /artistas) van a la
// pantalla que toca, con lo que se buscaba
const DeAntes = ({ falta }: { falta?: string }) => {
  const { que } = useParams(), p = new URLSearchParams(useLocation().search);
  for (const k of ['reel', 'foto', 'subir']) if (p.get(k)) return <Navigate to={`/feed?${k}=${encodeURIComponent(p.get(k)!)}`} replace />;
  if (p.get('ciudad')) p.set('donde', p.get('ciudad')!);
  const f = deDireccion(que ?? falta, p);
  return <Navigate to={f.falta || f.q || f.donde || f.cuando ? aDonde(f) : INICIO} replace />;
};

// Al ir a otra pantalla se empieza por arriba; al volver atrás, el navegador deja donde estabas
const Arriba = () => {
  const { pathname } = useLocation(), como = useNavigationType();
  useLayoutEffect(() => { if (como === 'PUSH') window.scrollTo(0, 0); }, [pathname, como]);
  return null;
};

// La portada y las páginas por perfil son la web (web.html), fuera de la app: desde aquí se sale a
// ella cargando la página. Si este documento YA se abrió en esa dirección es que no hay red y el
// service worker ha puesto la app en su sitio: entonces, a tus fechas (y no se da vueltas)
const ABIERTA_EN = window.location.pathname;
const ALaWeb = () => {
  const { pathname } = useLocation();
  const sinRed = pathname === ABIERTA_EN;
  useEffect(() => { if (!sinRed) window.location.assign(pathname); }, [sinRed, pathname]);
  return sinRed ? <Navigate to={INICIO} replace /> : null;
};

// Check if already logged in to redirect from auth pages
const RequireAnon = () => {
  const { user, userProfile, loading, profileLoading } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from;
  if (!loading && !profileLoading && user) {
    // Sin ficha todavía (alta a medias) o sin onboarding: primero el onboarding
    if (!userProfile || !userProfile.onboardingCompleted) return <Navigate to="/onboarding" replace state={{ from }} />;
    return <Navigate to={from || INICIO} replace />;
  }

  return <Outlet />;
};



function App() {
  useAutoUpdate();

  return (
    <MotionConfig reducedMotion="user">
      <ThemeInit />
      <AuthProvider>
        <Router>
          <Arriba />
          <Suspense fallback={
            <div className="h-screen w-full flex items-center justify-center bg-background">
              <Loader2 className="h-8 w-8 animate-spin text-foreground/45" aria-label="Cargando" />
            </div>
          }>
            <Routes>
              {/* La app instalada y quien ya tiene sesión entran por aquí (web.html y manifest.json) */}
              <Route path="/app" element={<Navigate to={INICIO} replace />} />
              {RUTAS_WEB.map(r => <Route key={r} path={r} element={<ALaWeb />} />)}

              {/* Legal — públicas, sin layout */}
              <Route path="/aviso-legal" element={<LegalNotice />} />
              <Route path="/privacidad" element={<PrivacyPolicy />} />
              <Route path="/terminos" element={<TermsOfService />} />
              <Route path="/cookies" element={<CookiePolicy />} />
              <Route path="/avisos-derechos" element={<AvisosDerechos />} />

              {/* Entrar, hacerse la cuenta y el primer día */}
              <Route element={<Entrada />}>
                <Route element={<RequireAnon />}>
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                </Route>
                <Route element={<RequireAuthSimple />}>
                  <Route path="/onboarding" element={<Onboarding />} />
                </Route>
              </Route>

              {/* El bolo: el repertorio a pantalla completa, sin barras de la app */}
              <Route path="/cancionero/repertorio/:id/tocar" element={<TocarRepertorio />} />
              {/* El repertorio que se comparte con el grupo: sin cuenta y sin la app alrededor */}
              <Route path="/grupo" element={<Grupo />} />
              <Route path="/grupo/:id" element={<Grupo />} />
              <Route path="/bolo" element={<BoloGrupo />} />
              <Route path="/bolo/:id" element={<BoloGrupo />} />
              {/* La chuleta del taller de rumba (Pallejà): abierta, sin cuenta y sin la app alrededor */}
              <Route path="/taller" element={<Taller />} />
              {/* La vuelta de Spotify: crea la playlist del repertorio (fuera del layout) */}
              <Route path="/spotify" element={<SpotifyVuelta />} />

              <Route element={<MainLayout />}>
                {/* Con la barra de la app (antes tenían la de la web: se cortaba bajo la barra de estado del iPhone) */}
                <Route path="/artist/:slug" element={<FichaPersona />} />
                <Route path="/rodrigo" element={<Rodrigo />} />
                {/* Públicas: todo se puede VER sin cuenta */}
                {/* El inicio: «¿Qué necesitas?», lo que te toca y lo que hay cerca */}
                <Route path="/inicio" element={<Inicio />} />
                <Route path="/market" element={<Mercado />} />
                <Route path="/eventos" element={<Bolos />} />
                <Route path="/se-busca" element={<SeBusca />} />
                <Route path="/explorar" element={<Buscar />} />
                <Route path="/explorar/:que" element={<Categoria />} />
                <Route path="/feed" element={<Feed />} />
                <Route path="/eventos/:id" element={<FichaBolo />} />
                {/* Tus bolos. Sin cuenta también (lo del móvil) */}
                <Route path="/mis-bolos" element={<MisBolos />} />
                <Route path="/mis-bolos/:id" element={<MiBolo />} />
                <Route path="/muro/:que?" element={<DeAntes />} />
                <Route path="/discover" element={<DeAntes />} />
                <Route path="/artistas" element={<DeAntes falta="banda" />} />
                <Route path="/sonido" element={<DeAntes falta="tecnico" />} />
                {/* Publicar algo: se rellena sin cuenta y se pide entrar al publicarlo */}
                <Route path="/publicar" element={<Colgar />} />
                <Route path="/market/create" element={<Colgar />} />
                <Route path="/eventos/crear" element={<Navigate to="/publicar" replace />} />
                <Route path="/market/:id" element={<FichaAnuncio />} />
                <Route path="/profile/:id" element={<FichaPersona />} />
                <Route path="/reels" element={<Reels />} />
                <Route path="/reels/:id" element={<Reels />} />
                {/* Cancionero: letras y acordes pegados de cualquier web, limpios. Sin cuenta se guarda en
                    el dispositivo; con cuenta, también en users/{uid}/canciones */}
                <Route path="/cancionero" element={<Cancionero />} />
                <Route path="/cancionero/nueva" element={<EditarCancion />} />
                <Route path="/cancionero/escuchar" element={<SacarAcordes />} />
                <Route path="/cancionero/:id" element={<LeerCancion />} />
                <Route path="/cancionero/:id/editar" element={<EditarCancion />} />
                <Route path="/cancionero/repertorio/:id" element={<Repertorio />} />
                <Route path="/cancionero/bolo/:id" element={<BoloEditar />} />

                {/* Acciones: publicar, escribir y gestionar requieren cuenta */}
                <Route element={<RequireAuthCompleted />}>
                  <Route path="/messages" element={<Messages />} />
                  {/* Quién hay cerca para escribirle. Solo con cuenta: nadie sale sin haberlo activado */}
                  <Route path="/mapa" element={<Mapa />} />
                  <Route path="/profile" element={<Profile />} />
                  {/* Tu ficha, retocada donde se lee. Las fotos, los vídeos y los precios van dentro */}
                  <Route path="/panel" element={<PanelGateway />} />
                  <Route path="/panel/perfil" element={<MiFicha key="musico" cara="musico" />} />
                  <Route path="/panel/perfil-tecnico" element={<MiFicha key="tecnico" cara="tecnico" />} />
                  <Route path="/panel/perfil-organizador" element={<MiFicha key="sala" cara="sala" />} />
                  <Route path="/panel/multimedia" element={<Navigate to="/panel/perfil" replace />} />
                  <Route path="/panel/servicios" element={<Navigate to="/panel/perfil" replace />} />
                  <Route path="/panel/servicios-tecnicos" element={<Navigate to="/panel/perfil-tecnico" replace />} />
                  <Route path="/panel/eventos" element={<Navigate to="/mis-bolos" replace />} />
                  <Route path="/panel/calendario" element={<MiCalendario />} />
                  <Route path="/panel/ajustes" element={<Ajustes />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Route>
            </Routes>
            <YaEsta />
          </Suspense>
          <Suspense fallback={null}>
            <CookieBanner />
            <VisorDiagramas />
          </Suspense>
          <Suspense fallback={null}>
            <Analytics />
          </Suspense>
          {/* Bajo la barra de arriba, sin taparla; el aspecto, en index.css */}
          <Toaster position="top-center" offset={{ top: 'calc(var(--menu) + 12px)' }} mobileOffset={{ top: 'calc(var(--menu) + env(safe-area-inset-top) + 8px)' }} />
          <AvisoPruebas />
          <DirectoEnVivo />
          <AvisosEnMarcha />
        </Router>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
