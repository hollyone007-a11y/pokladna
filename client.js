import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/index.js';

export default function Login() {
  const { login, setUser } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ email: '', password: '', name: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (mode === 'login') {
        await login(form.email, form.password);
      } else {
        const { token, user } = await api.auth.register(form);
        localStorage.setItem('token', token);
        setUser(user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-mark">P</div>
          <div className="auth-title">Pokladna</div>
          <div className="auth-sub">Система учёта</div>
        </div>
        <div className="card" style={{padding:'28px'}}>
          {error && <div className="alert alert-error" style={{marginBottom:16}}>{error}</div>}
          <form className="auth-form" onSubmit={submit}>
            {mode === 'register' && (
              <div className="field">
                <label className="label">Имя</label>
                <input className="input" value={form.name} onChange={set('name')} placeholder="Иван Петров" required />
              </div>
            )}
            <div className="field">
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={set('email')} placeholder="admin@example.com" required />
            </div>
            <div className="field">
              <label className="label">Пароль</label>
              <input className="input" type="password" value={form.password} onChange={set('password')} placeholder="••••••••" required />
            </div>
            <button className="btn btn-primary btn-lg w-full" style={{justifyContent:'center'}} disabled={loading}>
              {loading ? <><span className="spinner" style={{width:16,height:16}}/>Вход...</> : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
            </button>
          </form>
          <div className="auth-switch">
            {mode === 'login' ? <>Нет аккаунта? <span onClick={() => setMode('register')}>Регистрация</span></> : <>Есть аккаунт? <span onClick={() => setMode('login')}>Войти</span></>}
          </div>
        </div>
      </div>
    </div>
  );
}
