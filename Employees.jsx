import { useState, useEffect } from 'react';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';
import { api } from '../api/index.js';

export default function Timesheets() {
  const { month, year } = usePeriod();
  const [employees, setEmployees] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [hours, setHours] = useState({});
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.employees.list({ status: 'active' }),
      api.timesheets.list({ month, year }),
      api.months.status(),
    ]).then(([emps, ts, statuses]) => {
      setEmployees(emps);
      setTimesheets(ts);
      const isClosed = statuses.some(s => +s.month === month && +s.year === year);
      setClosed(isClosed);
      const h = {};
      ts.forEach(t => { h[t.employee_id] = t.hours; });
      setHours(h);
    }).finally(() => setLoading(false));
  }, [month, year]);

  const saveHours = async (empId) => {
    setSaving(s => ({ ...s, [empId]: true }));
    try {
      await api.timesheets.save({ employee_id: empId, month, year, hours: hours[empId] || 0 });
      const ts = await api.timesheets.list({ month, year });
      setTimesheets(ts);
    } catch(e) { alert(e.message); }
    setSaving(s => ({ ...s, [empId]: false }));
  };

  const totalHours = Object.values(hours).reduce((s, h) => s + (parseFloat(h) || 0), 0);
  const totalSalary = employees.reduce((s, e) => s + (parseFloat(hours[e.id]) || 0) * parseFloat(e.hourly_rate), 0);

  if (loading) return <div className="loading-wrap"><div className="spinner"/></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Табель</div>
          <div className="page-sub">{MONTHS_RU[month-1]} {year}</div>
        </div>
        {closed && <span className="closed-badge">⊗ Месяц закрыт</span>}
      </div>
      <div className="grid grid-3" style={{marginBottom:20}}>
        <div className="stat-card blue"><div className="stat-label">Сотрудников</div><div className="stat-value blue">{employees.length}</div></div>
        <div className="stat-card"><div className="stat-label">Всего часов</div><div className="stat-value mono">{totalHours}</div></div>
        <div className="stat-card yellow"><div className="stat-label">Расчётный ФОТ</div><div className="stat-value yellow mono">{fmt(totalSalary)}</div></div>
      </div>
      <div className="card" style={{padding:0}}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Сотрудник</th><th>Объект</th><th>Ставка</th>
                <th>Часы</th><th>Сумма</th><th></th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => {
                const h = parseFloat(hours[emp.id]) || 0;
                const total = h * parseFloat(emp.hourly_rate);
                return (
                  <tr key={emp.id}>
                    <td style={{fontWeight:600}}>{emp.name}</td>
                    <td style={{color:'var(--text2)'}}>{emp.object_name || '—'}</td>
                    <td className="mono">{fmt(emp.hourly_rate)}</td>
                    <td>
                      <input
                        className="input" type="number" min="0" max="744" step="0.5"
                        value={hours[emp.id] ?? ''}
                        onChange={e => setHours(h => ({...h, [emp.id]: e.target.value}))}
                        style={{width:90}} disabled={closed}
                      />
                    </td>
                    <td className="mono" style={{color:'var(--green)',fontWeight:600}}>{fmt(total)}</td>
                    <td>
                      {!closed && (
                        <button className="btn btn-primary btn-sm" onClick={() => saveHours(emp.id)} disabled={saving[emp.id]}>
                          {saving[emp.id] ? '...' : 'Сохранить'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{background:'var(--bg3)'}}>
                <td colSpan={3} style={{fontWeight:700, padding:'11px 14px'}}>Итого</td>
                <td className="mono" style={{fontWeight:700, padding:'11px 14px'}}>{totalHours}</td>
                <td className="mono" style={{color:'var(--green)',fontWeight:700, padding:'11px 14px'}}>{fmt(totalSalary)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
