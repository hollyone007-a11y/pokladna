import { useState, useEffect } from 'react';
import { api } from '../api/index.js';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';

export default function MonthClose() {
  const { month, year } = usePeriod();
  const [closedMonths, setClosedMonths] = useState([]);
  const [salaryData, setSalaryData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [closing, setClosing] = useState(false);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isClosed = closedMonths.some(c => c.month === month && c.year === year);

  const load = () => {
    setLoading(true);
    Promise.all([
      api.months.status(),
      api.salary.list({ month, year }),
    ]).then(([s, sal]) => {
      setClosedMonths(s);
      setSalaryData(sal);
    }).finally(() => setLoading(false));
  };

  useEffect(load, [month, year]);

  const closeMonth = async () => {
    if (!confirm(`Закрыть ${MONTHS_RU[month-1]} ${year}? Все данные станут неизменяемыми.`)) return;
    setClosing(true); setError(''); setSuccess('');
    try {
      await api.months.close({ month, year, notes });
      setSuccess(`Месяц ${MONTHS_RU[month-1]} ${year} успешно закрыт!`);
      load();
    } catch(e) { setError(e.message); } finally { setClosing(false); }
  };

  const totalNet = salaryData.reduce((s, r) => s + parseFloat(r.net || 0), 0);
  const totalGross = salaryData.reduce((s, r) => s + parseFloat(r.gross || 0), 0);
  const totalAdvances = salaryData.reduce((s, r) => s + parseFloat(r.advances || 0), 0);

  if (loading) return <div className="loading-wrap"><div className="spinner"/></div>;

  return (
    <div style={{maxWidth:800}}>
      <div className="page-header">
        <div>
          <div className="page-title">Закрытие месяца</div>
          <div className="page-sub">{MONTHS_RU[month-1]} {year}</div>
        </div>
        {isClosed && <span className="closed-badge">⊗ Закрыт</span>}
      </div>

      {isClosed ? (
        <div className="alert alert-warning" style={{marginBottom:24}}>
          ⚠ Месяц {MONTHS_RU[month-1]} {year} уже закрыт. Данные заморожены и недоступны для редактирования.
        </div>
      ) : (
        <div className="alert alert-info" style={{marginBottom:24}}>
          ℹ Перед закрытием убедитесь, что все данные введены корректно: табель, авансы, жильё, расчёт зарплат.
        </div>
      )}

      <div className="grid grid-3" style={{marginBottom:24}}>
        <div className="stat-card">
          <div className="stat-label">Начислено (gross)</div>
          <div className="stat-value mono">{fmt(totalGross)}</div>
          <div className="stat-sub">до вычетов</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Авансы</div>
          <div className="stat-value red mono">{fmt(totalAdvances)}</div>
          <div className="stat-sub">выдано</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">К выплате (net)</div>
          <div className="stat-value green mono">{fmt(totalNet)}</div>
          <div className="stat-sub">итого</div>
        </div>
      </div>

      {salaryData.length > 0 && (
        <div className="card" style={{marginBottom:24}}>
          <div className="section-title" style={{marginBottom:12}}>Зарплата за {MONTHS_RU[month-1]}</div>
          <table className="table">
            <thead>
              <tr><th>Сотрудник</th><th>Часы</th><th>Начислено</th><th>Аванс</th><th>Жильё</th><th>К выплате</th></tr>
            </thead>
            <tbody>
              {salaryData.map(r => (
                <tr key={r.id}>
                  <td style={{fontWeight:600}}>{r.employee_name}</td>
                  <td className="mono">{r.hours}</td>
                  <td className="mono">{fmt(r.gross)}</td>
                  <td className="mono" style={{color:'var(--red)'}}>{fmt(r.advances)}</td>
                  <td className="mono" style={{color:'var(--yellow)'}}>{fmt(r.housing)}</td>
                  <td className="mono" style={{color:'var(--green)',fontWeight:700}}>{fmt(r.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!isClosed && (
        <div className="card">
          <div className="section-title" style={{marginBottom:12}}>Закрыть месяц</div>
          {error && <div className="alert alert-error" style={{marginBottom:12}}>{error}</div>}
          {success && <div className="alert alert-success" style={{marginBottom:12}}>{success}</div>}
          <div className="field" style={{marginBottom:16}}>
            <label className="label">Примечание к закрытию</label>
            <textarea className="textarea input" rows={3} placeholder="Необязательное примечание..."
              value={notes} onChange={e => setNotes(e.target.value)} />
          </div>
          <button className="btn btn-danger btn-lg" onClick={closeMonth} disabled={closing}>
            {closing ? <><div className="spinner" style={{width:16,height:16}}/> Закрытие...</> : '⊗ Закрыть месяц'}
          </button>
        </div>
      )}

      <div style={{marginTop:32}}>
        <div className="section-title" style={{marginBottom:12}}>История закрытий</div>
        <div className="card">
          {closedMonths.length === 0 ? (
            <div className="empty"><div className="empty-sub">Нет закрытых месяцев</div></div>
          ) : (
            <table className="table">
              <thead><tr><th>Период</th><th>Закрыт</th><th>Время</th></tr></thead>
              <tbody>
                {closedMonths.map(c => (
                  <tr key={c.month+'-'+c.year}>
                    <td style={{fontWeight:700}}>{MONTHS_RU[c.month-1]} {c.year}</td>
                    <td style={{color:'var(--green)'}}>⊗ Закрыт</td>
                    <td className="mono" style={{color:'var(--text3)'}}>{new Date(c.closed_at).toLocaleString('ru')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
