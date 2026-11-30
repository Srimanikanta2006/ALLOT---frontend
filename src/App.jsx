// Root component: global providers and code-split client-side routes.
import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { FleetProvider } from './context/FleetContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import Home from './pages/Home.jsx';

const Console = lazy(() => import('./pages/Console.jsx'));
const Overview = lazy(() => import('./components/console/Overview.jsx'));
const Dispatch = lazy(() => import('./components/console/Dispatch.jsx'));
const Fleet = lazy(() => import('./components/console/Fleet.jsx'));
const RequestView = lazy(() => import('./components/console/RequestView.jsx'));
const Inquiries = lazy(() => import('./components/console/Inquiries.jsx'));

// Start each page at the top (but keep #section links working)
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => { if (!hash) scrollTo(0, 0); }, [pathname, hash]);
  return null;
}

function RouteFallback() {
  return <div className="route-loading" role="status" aria-live="polite">Loading workspace…</div>;
}

export default function App() {
  return (
    <FleetProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/console" element={<Console />}>
                <Route index element={<Navigate to="overview" replace />} />
                <Route path="overview" element={<Overview />} />
                <Route path="dispatch" element={<Dispatch />} />
                <Route path="fleet" element={<Fleet />} />
                <Route path="request" element={<RequestView />} />
                <Route path="inquiries" element={<Inquiries />} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </ToastProvider>
    </FleetProvider>
  );
}
