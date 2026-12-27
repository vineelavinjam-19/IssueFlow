import { useAuth } from './AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return <p>Loading IssueFlow...</p>;

  return user ? <Dashboard /> : <Login />;
}
