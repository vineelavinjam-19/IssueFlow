import { useState } from 'react';
import type { FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../AuthContext';
import axios from 'axios';

export default function Login() {
  const { login, register } = useAuth();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(
        axios.isAxiosError(err)
          ? err.response?.data?.error?.message || 'Unable to connect to the server'
          : 'Something went wrong'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand">
          <ShieldCheck size={32} />
          <h1>IssueFlow</h1>
        </div>

        <p>Smart IT Incident & SLA Management</p>

        <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <label>
              Full name
              <input value={name}
                onChange={e => setName(e.target.value)}
                required />
            </label>
          )}

          <label>
            Email address
            <input type="email" value={email}
              onChange={e => setEmail(e.target.value)}
              required />
          </label>

          <label>
            Password
            <input type="password" value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={8} required />
          </label>

          {error && <div className="error">{error}</div>}

          <button className="primary" disabled={busy}>
            {busy ? 'Please wait...' : isRegister ? 'Register' : 'Sign in'}
          </button>
        </form>

        <button className="text-button"
          onClick={() => {
            setIsRegister(!isRegister);
            setError('');
          }}>
          {isRegister ? 'Already registered? Sign in' : 'New user? Create an account'}
        </button>
      </div>
    </div>
  );
}
