import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api/client.js';
import { fmt, Alert, MONTHS, Spinner } from '../components/UI.jsx';
import { usePeriod } from '../context/PeriodContext.jsx';
import { MONTHS as MN } from '../context/PeriodContext.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { month, year } = usePeriod();
  const [salary, setSalary] = useState(null);
  const [advances, setAdvances] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState(user?.name || '');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!user?.employee_id) { setLoading(false); return; }
    Promise.all([
      api.salary.list(`?employee_id=${user.employee_id}&month=${month}&year=${year}`),
      api.advances.list(`?employee_id=${user.employee_id}&month=${month}&year=${year}`),
      api.timesheets.list(`?employee_id=${user.employee_id}&month=${month}&year=${year}`),
    ]).then(([s, a, t]) => {
      setSalary(s[0] || null);
      setAdvances(a);
      setTimesheets(t);
    }).finally(() => setLoading(false));
  }, [user, month, year]);

  const saveProfile = async (e) => {
    e.preventDefault(); setErr(''); setMsg('');
    try {
      await api.auth.updateMe({ name, ...(password ? { password } : {}) });
      setMsg('Сохранено'); setPassword('');
      const u = await api.auth.me();
      setUser(u);
    } catch (e) { setErr(e.message); }
  };

  if (loading) return <div className="page"><Spinner /></div>;

  const rows = [
    { label: 'Часы', value: salary ? `${salary.hours} ч` : timesheets[0] ? `${timesheets[0].hours} ч` : '—' },
    { label: 'Ставка', value: salary ? `${fmt(salary.hourly_rate)} Kč/ч` : '—' },
    { label: 'Начислено', value: salary ? `${fmt(salary.gross)} Kč` : '—' },
    { label: 'Авансы', value: `${fmt(advances.reduce((s, a) => s + parseFloat(a.amount), 0))} Kč` },
    { label: 'Жильё', value: salary ? `${fmt(salary.housing)} Kč` : '—' },
    { label: 'Удержания', value: salary ? `${fmt(salary.custom_deductions)} Kč` : '—' },
    { label: 'Бонусы', value: salary ? `${fmt(salary.custom_bonuses)} Kč` : '—' },
    { label: 'К выплате', value: salary ? `${fmt(salary.net)} Kč` : '—', highlight: true },
  ];

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Личный кабинет</h1>
          <p className="page-subtitle">{MN[month-1]} {year}</p>
        </div>
      </div>

      <div className="two-col">
        <div>
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>
              Расчёт за {MN[month-1]} {year}
            </div>
            {!user.employee_id ? (
              <p style={{ color: 'var(--text3)' }}>Нет привязки к сотруднику</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {rows.map(r => (
                  <div key={r.label} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '10px 12px',
                    background: r.highlight ? 'var(--accent-glow)' : 'var(--bg3)',
                    borderRadius: 8,
                    borderLeft: r.highlight ? '3px solid var(--accent)' : 'none',
                  }}>
                    <span style={{ fontSize: 13, color: 'var(--text2)' }}>{r.label}</span>
                    <span style={{
                      fontFamily: 'var(--mono)', fontSize: 14, fontWeight: r.highlight ? 700 : 400,
                      color: r.highlight ? 'var(--accent2)' : 'var(--text)'
                    }}>{r.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {advances.length > 0 && (
            <div className="card">
              <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Авансы за месяц</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {advances.map(a => (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
                    <span style={{ color: 'var(--text2)' }}>{new Date(a.date).toLocaleDateString('ru-RU')}</span>
                    <span style={{ fontFamily: 'var(--mono)' }}>{fmt(a.amount)} Kč</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 16 }}>Настройки профиля</div>
          {msg && <Alert type="success">{msg}</Alert>}
          {err && <Alert type="error">{err}</Alert>}
          <form onSubmit={saveProfile}>
            <div className="form-group">
              <label className="form-label">Имя</label>
              <input className="form-input" value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" value={user?.email} disabled style={{ opacity: 0.5 }} />
            </div>
            <div className="form-group">
              <label className="form-label">Новый пароль</label>
              <input className="form-input" type="password" value={password}
                onChange={e => setPassword(e.target.value)} placeholder="Оставьте пустым, чтобы не менять" />
            </div>
            <button className="btn btn-primary" type="submit">Сохранить</button>
          </form>
        </div>
      </div>
    </div>
  );
}
