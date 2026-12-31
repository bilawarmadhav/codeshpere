import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Home from './pages/Home';
import ArchiveDashboard from './pages/ArchiveDashboard';
import PhaseSelection from './pages/PhaseSelection';
import Phase2Intro from './pages/Phase2Intro';
import Phase2Quiz from './pages/Phase2Quiz';
import Phase2Result from './pages/Phase2Result';
import AdminLogin from './pages/AdminLogin';
import AdminPhaseSelection from './pages/AdminPhaseSelection';
import AdminDashboard from './pages/AdminDashboard';
import AdminDashboardPhase2 from './pages/AdminDashboardPhase2';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/admin" element={<Navigate to="/admin/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/selection" element={<PhaseSelection />} />
        <Route path="/archive" element={<ArchiveDashboard />} />
        
        {/* Phase 2 Routes */}
        <Route path="/phase2" element={<Phase2Intro />} />
        <Route path="/phase2/quiz" element={<Phase2Quiz />} />
        <Route path="/phase2/result" element={<Phase2Result />} />

        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/selection" element={<AdminPhaseSelection />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/dashboard/phase2" element={<AdminDashboardPhase2 />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
