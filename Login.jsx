import { useState, useEffect } from 'react';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';
import { api } from '../api/index.js';

export default function Salary() {
  const { month, year } = usePeriod();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [closed, setClosed] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([api.salary.list({ month, year }), api.months.status()])
      .then(([r, statuses]) => {
        setRecords(r);
        setClosed(statuses.some(s => +s.month === month && +s.year === year));
      }).finally(() => setLoading(false));
  };

  useEffect(load, [month, year]);

  const calculate = async () => {
    setCalculating(true);
    try { await api.salary.calculate({ month, year }); load(); }
    catch(e) { alert(e.message); }
    finally { setCalculating(false); }
  };

  const totals = records.reduce((s, r) => ({
    gross: s.gross + parseFloat(r.gross),
    advances: s.advances + parseFloat(r.advances),
    housing: s.housing + parseFloat(r.housing),
    deductions: s.deductions + parseFloat(r.custom_deductions),
    bonuses: s.bonuses + parseFloat(r.custom_bonuses),
    net: s.net + parseFloat(r.net),
  }), { gross:0, advances:0, housing:0, deductions:0, bonuses:0, net:0 });

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Зарплата</div>
          <div className="page-sub">{MONTHS_RU[month-1]} {year}</div>
        </div>
        <div style={{display:'flex',gap:10,alignItems:'center'}}>
          {closed && <span className="closed-badge">⊗ Закрыт</span>}
          {!closed && <button className="btn btn-primary" onClick={calculate} disabled={calculating}>
            {calculating ? <><span className="spinner" style={{width:14,height:14}}/>Расчёт...</> : '⟳ Рассчитать'}
          </button>}
        </div>
      </div>

      <div className="grid grid-4" style={{marginBottom:20}}>
        <div className="stat-card"><div className="stat-label">Начислено</div><div className="stat-value mono">{fmt(totals.gross)}</div></div>
        <div className="stat-card red"><div className="stat-label">Авансы</div><div className="stat-value red mono">{fmt(totals.advances)}</div></div>
        <div className="stat-card yellow"><div className="stat-label">Жильё</div><div className="stat-value yellow mono">{fmt(totals.housing)}</div></div>
        <div className="stat-card green"><div className="stat-label">К выплате</div><div className="stat-value green mono">{fmt(totals.net)}</div></div>
      </div>

      {loading ? <div className="loading-wrap"><div className="spinner"/></div> : records.length === 0 ? (
        <div className="card"><div className="empty"><div className="empty-icon">◎</div><div className="empty-text">Нет данных</div><div className="empty-sub">Нажмите "Рассчитать" для формирования</div></div></div>
      ) : (
        <div className="card" style={{padding:0}}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Сотрудник</th><th>Объект</th><th>Часы</th><th>Ставка</th>
                  <th>Начислено</th><th>Авансы</th><th>Жильё</th>
                  <th>Вычеты</th><th>Бонусы</th><th>К выплате</th>
                </tr>
              </thead>
              <tbody>
                {records.map(r => (
                  <tr key={r.id}>
                    <td style={{fontWeight:600}}>{r.employee_name}</td>
                    <td style={{color:'var(--text2)'}}>{r.object_name||'—'}</td>
                    <td className="mono">{r.hours}</td>
                    <td className="mono">{fmt(r.hourly_rate)}</td>
                    <td className="mono">{fmt(r.gross)}</td>
                    <td className="mono" style={{color:'var(--red)'}}>{parseFloat(r.advances)>0?`−${fmt(r.advances)}`:'—'}</td>
                    <td className="mono" style={{color:'var(--yellow)'}}>{parseFloat(r.housing)>0?`−${fmt(r.housing)}`:'—'}</td>
                    <td className="mono" style={{color:'var(--red)'}}>{parseFloat(r.custom_deductions)>0?`−${fmt(r.custom_deductions)}`:'—'}</td>
                    <td className="mono" style={{color:'var(--green)'}}>{parseFloat(r.custom_bonuses)>0?`+${fmt(r.custom_bonuses)}`:'—'}</td>
                    <td className="mono" style={{color:'var(--green)',fontWeight:700}}>{fmt(r.net)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr style={{background:'var(--bg3)',fontWeight:700}}>
                  <td colSpan={4} style={{padding:'11px 14px'}}>Итого</td>
                  <td className="mono" style={{padding:'11px 14px'}}>{fmt(totals.gross)}</td>
                  <td className="mono" style={{color:'var(--red)',padding:'11px 14px'}}>{fmt(totals.advances)}</td>
                  <td className="mono" style={{color:'var(--yellow)',padding:'11px 14px'}}>{fmt(totals.housing)}</td>
                  <td className="mono" style={{color:'var(--red)',padding:'11px 14px'}}>{fmt(totals.deductions)}</td>
                  <td className="mono" style={{color:'var(--green)',padding:'11px 14px'}}>{fmt(totals.bonuses)}</td>
                  <td className="mono" style={{color:'var(--green)',padding:'11px 14px'}}>{fmt(totals.net)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
