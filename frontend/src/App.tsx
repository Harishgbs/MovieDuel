import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { GameProvider } from './context/GameContext';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { NetworkBanner } from './components/layout/NetworkBanner';
import { warmUpServer } from './lib/api';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Dashboard } from './pages/Dashboard';
import { SinglePlayer } from './pages/SinglePlayer';
import { CreateRoom } from './pages/CreateRoom';
import { JoinRoom } from './pages/JoinRoom';
import { GameRoom } from './pages/GameRoom';
import { Leaderboard } from './pages/Leaderboard';
import { Profile } from './pages/Profile';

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
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route element={<ProtectedShell />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/single-player" element={<SinglePlayer />} />
            <Route path="/create-room" element={<CreateRoom />} />
            <Route path="/join-room" element={<JoinRoom />} />
            <Route path="/game/:roomCode" element={<GameRoom />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/profile" element={<Profile />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
