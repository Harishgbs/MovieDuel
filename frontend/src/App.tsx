import { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { GameProvider } from './context/GameContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { NetworkBanner } from './components/layout/NetworkBanner';
import { warmUpServer } from './lib/api';

const Landing = lazy(() => import('./pages/Landing').then((m) => ({ default: m.Landing })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Signup = lazy(() => import('./pages/Signup').then((m) => ({ default: m.Signup })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const SinglePlayer = lazy(() => import('./pages/SinglePlayer').then((m) => ({ default: m.SinglePlayer })));
const DailyChallenge = lazy(() => import('./pages/DailyChallenge').then((m) => ({ default: m.DailyChallenge })));
const CreateRoom = lazy(() => import('./pages/CreateRoom').then((m) => ({ default: m.CreateRoom })));
const JoinRoom = lazy(() => import('./pages/JoinRoom').then((m) => ({ default: m.JoinRoom })));
const GameRoom = lazy(() => import('./pages/GameRoom').then((m) => ({ default: m.GameRoom })));
const Leaderboard = lazy(() => import('./pages/Leaderboard').then((m) => ({ default: m.Leaderboard })));
const Profile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.Profile })));

function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-duel-black">
      <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-duel-purple" />
    </div>
  );
}

function ProtectedShell() {
  return (
    <ProtectedRoute>
      <SocketProvider>
        <GameProvider>
          <Outlet />
        </GameProvider>
      </SocketProvider>
    </ProtectedRoute>
  );
}

function App() {
  useEffect(() => {
    warmUpServer();
  }, []);

  return (
    <BrowserRouter>
      <NetworkBanner />
      <AuthProvider>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route element={<ProtectedShell />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/single-player" element={<SinglePlayer />} />
              <Route path="/daily" element={<DailyChallenge />} />
              <Route path="/create-room" element={<CreateRoom />} />
              <Route path="/join-room" element={<JoinRoom />} />
              <Route path="/game/:roomCode" element={<GameRoom />} />
              <Route path="/leaderboard" element={<Leaderboard />} />
              <Route path="/profile" element={<Profile />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
