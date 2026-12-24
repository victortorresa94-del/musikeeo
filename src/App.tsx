import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useLocation, useNavigationType, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useEffect, useLayoutEffect, Suspense, lazy } from 'react';
import { MainLayout } from './layouts/MainLayout';
import { useAutoUpdate } from './hooks/useAutoUpdate';
import { THEME_KEY, applyTheme } from './hooks/useTheme';
import { RUTAS_WEB } from './config/web';
import { DE_EXPLORAR } from './config/faltas';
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
import { PanelLayout } from './layouts/PanelLayout';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { Toaster } from 'sonner';
import AvisoPruebas from './components/AvisoPruebas';
import DirectoEnVivo from './components/cancionero/DirectoEnVivo';
import { fichas } from './lib/fichas';

// Lazy Imports
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Ruta = lazy(() => import('./pages/ruta/Ruta'));
const Escenario = lazy(() => import('./pages/ruta/Escenario'));
const Muro = lazy(() => import('./pages/muro/Muro'));
const FichaBolo = lazy(fichas.bolo);
const PublishEventPage = lazy(() => import('./pages/events/publish/PublishEventPage'));
const Messages = lazy(() => import('./pages/messages/Messages'));
const ProductDetail = lazy(() => import('./pages/market/ProductDetail'));
const CreateListing = lazy(() => import('./pages/market/CreateListing'));
const Profile = lazy(() => import('./pages/profile/Profile'));
const PublicProfile = lazy(() => import('./pages/profile/PublicProfile'));
const Onboarding = lazy(() => import('./pages/onboarding/Onboarding'));
const Reels = lazy(() => import('./pages/reels/Reels'));
const RodrigoPage = lazy(() => import('./pages/rodrigo/RodrigoPage'));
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
const EmailVerificationBanner = lazy(() => import('./components/EmailVerificationBanner'));

// Artist/Panel Lazy Imports
const ArtistProfilePage = lazy(() => import('./pages/artist/ArtistProfilePage'));
const PanelProfilePage = lazy(() => import('./pages/panel/PanelProfilePage'));
const PanelOrganizerProfilePage = lazy(() => import('./pages/panel/PanelOrganizerProfilePage'));
const PanelProviderProfilePage = lazy(() => import('./pages/panel/PanelProviderProfilePage'));
const PanelCalendarPage = lazy(() => import('./pages/panel/PanelCalendarPage'));
const PanelMultimediaPage = lazy(() => import('./pages/panel/PanelMultimediaPage'));
const PanelServicesPage = lazy(() => import('./pages/panel/PanelServicesPage'));
const PanelSettingsPage = lazy(() => import('./pages/panel/PanelSettingsPage'));

// Guard: Requires Auth only (for Onboarding)
const RequireAuthSimple = () => {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="h-screen w-full flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Outlet />;
};

// Guard: Requires Auth + Onboarding Completed (para ACCIONES: publicar, mensajes, perfil propio).
// Se anida dentro de MainLayout, así que solo renderiza el Outlet.
const RequireAuthCompleted = () => {
  const { user, userProfile, loading, profileLoading } = useAuth();
  const location = useLocation();

  if (loading || profileLoading) return <div className="h-full min-h-[60vh] w-full flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary-ink" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;

  if (!userProfile || !userProfile.onboardingCompleted) {
    return <Navigate to="/onboarding" replace state={{ from: location.pathname + location.search }} />;
  }

  return <Outlet />;
};

// Guard for Panel routes
const RequirePanelAuth = () => {
  const { user, userProfile, loading, profileLoading } = useAuth();

  if (loading || profileLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background text-primary-ink">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!userProfile) {
    console.warn("RequirePanelAuth: User exists but no profile. Redirecting.");
    return <Navigate to="/onboarding" replace />;
  }

  if (!userProfile.onboardingCompleted) {
    return <Navigate to="/onboarding" replace />;
  }

  return <PanelLayout />;
};

// Intelligent Redirect for /panel
const PanelGateway = () => {
  const { userProfile, loading, profileLoading } = useAuth();

  if (loading || profileLoading) return <div className="h-full w-full flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>;

  // Redirect based on primary mode
  const mode = userProfile?.primaryMode || 'musician';

  if (mode === 'organizer') return <Navigate to="/panel/perfil-organizador" replace />;
  if (mode === 'provider') return <Navigate to="/panel/servicios-tecnicos" replace />;

  // Default to musician
  return <Navigate to="/panel/perfil" replace />;
};

// Las direcciones de antes (Feed, Explorar, Mercado, la lista de bolos) van al muro con lo que se
// buscaba: /explorar/bandas?ciudad=Girona es «Me falta una banda en Girona»
const DE_MERCADO: Record<string, string> = {
  guitarras: 'guitarra', bajos: 'guitarra', teclados: 'teclado', bateria: 'bateria', cuerdas: 'cuerdas',
  pa_sonido: 'altavoces', iluminacion: 'altavoces', recording: 'altavoces',
};
const AlMuro = ({ falta }: { falta?: string }) => {
  const { slug } = useParams();
  const p = new URLSearchParams(useLocation().search), n = new URLSearchParams();
  for (const [de, a] of [['q', 'q'], ['reel', 'reel'], ['subir', 'subir'], ['ciudad', 'donde']]) if (p.get(de)) n.set(a, p.get(de)!);
  const fecha = p.get('fecha');
  if (fecha) n.set('cuando', /^\d{4}-/.test(fecha) ? fecha : 'finde');
  const que = (slug && DE_EXPLORAR[slug]) || DE_MERCADO[p.get('category') ?? ''] || falta;
  return <Navigate to={`/muro${que ? `/${que}` : ''}${n.size ? `?${n}` : ''}`} replace />;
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
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
      <ThemeInit />
      <AuthProvider>
        <Router>
          <Arriba />
          <Suspense fallback={
            <div className="h-screen w-full flex items-center justify-center bg-background">
              <Loader2 className="h-8 w-8 animate-spin text-primary-ink" />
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


              <Route element={<RequireAnon />}>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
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

              {/* Onboarding - Protected but no layout */}
              <Route element={<RequireAuthSimple />}>
                <Route path="/onboarding" element={<Onboarding />} />
                <Route path="/publicar" element={<PublishEventPage />} />
              </Route>

              <Route element={<MainLayout />}>
                {/* Con la barra de la app (antes tenían la de la web: se cortaba bajo la barra de estado del iPhone) */}
                <Route path="/artist/:slug" element={<ArtistProfilePage />} />
                <Route path="/rodrigo" element={<RodrigoPage />} />
                {/* Tus fechas en la carretera: el inicio. Sin cuenta también (lo del móvil) */}
                <Route path="/ruta" element={<Ruta />} />
                <Route path="/ruta/:id" element={<Escenario />} />
                {/* Públicas: todo se puede VER sin cuenta */}
                {/* El muro: todo lo que hay, y la frase que lo ordena («Me falta un bajista…») */}
                <Route path="/muro/:que?" element={<Muro />} />
                <Route path="/feed" element={<AlMuro />} />
                <Route path="/explorar" element={<AlMuro />} />
                <Route path="/explorar/:slug" element={<AlMuro />} />
                <Route path="/discover" element={<AlMuro />} />
                <Route path="/artistas" element={<AlMuro falta="banda" />} />
                <Route path="/sonido" element={<AlMuro falta="tecnico" />} />
                <Route path="/eventos" element={<AlMuro falta="bolo" />} />
                <Route path="/eventos/:id" element={<FichaBolo />} />
                <Route path="/market" element={<AlMuro falta="equipo" />} />
                <Route path="/market/:id" element={<ProductDetail />} />
                <Route path="/profile/:id" element={<PublicProfile />} />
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
                  <Route path="/market/create" element={<CreateListing />} />
                  {/* Un solo flujo para publicar bolos: /publicar (este tenía una «IA» de mentira) */}
                  <Route path="/eventos/crear" element={<Navigate to="/publicar" replace />} />
                  <Route path="/profile" element={<Profile />} />
                </Route>
              </Route>

              {/* Panel Routes */}
              {/* Panel Routes (Dynamic based on role) */}
              <Route element={<RequirePanelAuth />}>
                {/* Dashboard Gateway - Redirects to primary mode dashboard */}
                <Route path="/panel" element={<PanelGateway />} />

                {/* Musician Routes */}
                <Route path="/panel/perfil" element={<PanelProfilePage />} />
                <Route path="/panel/multimedia" element={<PanelMultimediaPage />} />
                <Route path="/panel/servicios" element={<PanelServicesPage />} />

                {/* Organizer Routes */}
                {/* «Mis bolos» vive en Mi perfil (antes enseñaba los de todo el mundo) */}
                <Route path="/panel/eventos" element={<Navigate to="/profile?ver=bolos" replace />} />
                <Route path="/panel/perfil-organizador" element={<PanelOrganizerProfilePage />} />

                {/* Provider Routes */}
                <Route path="/panel/servicios-tecnicos" element={<PanelServicesPage />} />
                <Route path="/panel/perfil-tecnico" element={<PanelProviderProfilePage />} />

                {/* Common Routes */}
                <Route path="/panel/calendario" element={<PanelCalendarPage />} />
                <Route path="/panel/ajustes" element={<PanelSettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <Suspense fallback={null}>
            <CookieBanner />
            <VisorDiagramas />
          </Suspense>
          <Suspense fallback={null}>
            <Analytics />
          </Suspense>
          <Suspense fallback={null}>
            <EmailVerificationBanner />
          </Suspense>
          {/* Bajo la barra de arriba, sin taparla; el aspecto, en index.css */}
          <Toaster position="top-center" offset={{ top: 'calc(var(--menu) + 12px)' }} mobileOffset={{ top: 'calc(var(--menu) + env(safe-area-inset-top) + 8px)' }} />
          <AvisoPruebas />
          <DirectoEnVivo />
        </Router>
      </AuthProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}

export default App;
