import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SavedPapersProvider } from './context/SavedPapersContext';
import { ConversationProvider } from './context/ConversationContext';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { DiscoverPage } from './pages/DiscoverPage';
import { LibraryPage } from './pages/LibraryPage';
import { AssistantPage } from './pages/AssistantPage';
import { TalkToPapersPage } from './pages/TalkToPapersPage';
import { PaperDetailsPage } from './pages/PaperDetailsPage';
import { LoginPage } from './pages/LoginPage';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SavedPapersProvider>
          <ConversationProvider>
            <AppLayout>
            <Routes>
              <Route path="/" element={<DiscoverPage />} />
              <Route path="/discover" element={<DiscoverPage />} />
              <Route path="/papers/*" element={<PaperDetailsPage />} />
              <Route path="/login" element={<LoginPage />} />

              <Route
                path="/library"
                element={
                  <ProtectedRoute>
                    <LibraryPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assistant"
                element={
                  <ProtectedRoute>
                    <AssistantPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/talk-to-papers"
                element={
                  <ProtectedRoute>
                    <TalkToPapersPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppLayout>
          </ConversationProvider>
        </SavedPapersProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
