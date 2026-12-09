import { lazy, Suspense, useEffect } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import Shell from '../components/Shell';
import ErrorBoundary from '../components/ErrorBoundary';
import { usePreferences } from '../lib/store';
const Home = lazy(() => import('../features/files/Home'));
const Document = lazy(() => import('../features/editor/Document'));
const Settings = lazy(() => import('../features/settings/Settings'));
const PdfStudio = lazy(() => import('../features/pdf/PdfStudio'));
export default function App() {
  const { theme, accent, hydrate } = usePreferences();
  useEffect(() => {
    void hydrate();
  }, [hydrate]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.accent = accent;
  }, [theme, accent]);
  return (
    <ErrorBoundary>
      <Shell>
        <Suspense
          fallback={
            <div className="content" role="status">
              Opening workspace…
            </div>
          }
        >
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/starred" element={<Home starredOnly />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/file/:id" element={<Document />} />
            <Route path="/pdf/:id" element={<PdfStudio />} />
            <Route
              path="*"
              element={
                <div className="content">
                  <h1>Page not found</h1>
                  <Link to="/">Back to files</Link>
                </div>
              }
            />
          </Routes>
        </Suspense>
      </Shell>
    </ErrorBoundary>
  );
}
