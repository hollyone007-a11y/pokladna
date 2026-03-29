import { useState, useEffect } from 'react';
import { api } from '../api/index.js';
import { MONTHS_RU, fmt } from '../context/PeriodContext.jsx';

export default function Archive() {
  const [archive, setArchive] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [tab, setTab] = useState('salary');

  useEffect(() => {
    api.months.archive().then(setArchive).finally(() => setLoading(false));
  }, []);

  const openArchive = async (item) => {
    setSelected(item);
    setDetailLoading(true);
    try {
      const d = await api.months.archiveDetail(item.month, item.year);
      setDetail(d.snapshot);
    } catch(e) { alert(e.message); }
    finally { setDetailLoading(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Архив</div>
          <div className="page-sub">Закрытые периоды · иммутабельные данные</div>
        </div>
      </div>

      <div style={{display:'grid', gridTemplateColumns: selected ? '280px 1fr' : '1fr', gap:16}}>
        <div>
          <div className="section-title" style={{marginBottom:12}}>Закрытые месяцы</div>
          {loading ? <div className="loading-wrap"><div className="spinner"/></div> : (
            archive.length === 0 ? (
              <div className="card">
                <div className="empty"><div className="empty-icon">◫</div><div className="empty-text">Нет закрытых периодов</div></div>
              </div>
            ) : (
              <div style={{display:'flex',flexDirection:'column',gap:8}}>
                {archive.map(item => (
                  <div key={item.month+'-'+item.year}
                    className="card card-sm"
                    style={{cursor:'pointer', borderColor: selected?.month === item.month && selected?.year === item.year ? 'var(--accent)' : 'var(--border)'}}
                    onClick={() => openArchive(item)}>
                    <div style={{fontWeight:700}}>{MONTHS_RU[item.month-1]} {item.year}</div>
                    <div style={{fontSize:12,color:'var(--text3)',marginTop:4,fontFamily:'var(--mono)'}}>
                      {new Date(item.closed_at).toLocaleDateString('ru')}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}
        </div>

        {selected && (
          <div>
            <div className="section-title" style={{marginBottom:12}}>
              {MONTHS_RU[selected.month-1]} {selected.year}
              <span className="badge badge-red" style={{marginLeft:8,fontWeight:700}}>ЗАКРЫТ</span>
            </div>

            {detailLoading ? <div className="loading-wrap"><div className="spinner"/></div> : detail && (
              <div className="card">
                <div className="tabs">
                  {['salary','timesheets','advances','housing','cash','expenses','income'].map(t => (
                    <button key={t} className={`tab ${tab===t?'active':''}`} onClick={() => setTab(t)}>
                      {{salary:'Зарплата',timesheets:'Табель',advances:'Авансы',housing:'Жильё',cash:'Касса',expenses:'Расходы',income:'Доходы'}[t]}
                    </button>
                  ))}
                </div>

                {tab === 'salary' && (
                  <table className="table">
                    <thead><tr><th>Сотрудник ID</th><th>Часы</th><th>Начислено</th><th>Аванс</th><th>Жильё</th><th>К выплате</th></tr></thead>
                    <tbody>
                      {detail.salary?.map(r => (
                        <tr key={r.id}>
                          <td className="mono" style={{color:'var(--text3)'}}>{r.employee_id?.slice(0,8)}…</td>
                          <td className="mono">{r.hours}</td>
                          <td className="mono">{fmt(r.gross)}</td>
                          <td className="mono" style={{color:'var(--red)'}}>{fmt(r.advances)}</td>
                          <td className="mono" style={{color:'var(--yellow)'}}>{fmt(r.housing)}</td>
                          <td className="mono" style={{color:'var(--green)',fontWeight:700}}>{fmt(r.net)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {tab === 'timesheets' && (
                  <table className="table">
                    <thead><tr><th>Сотрудник ID</th><th>Часы</th><th>Примечание</th></tr></thead>
                    <tbody>
                      {detail.timesheets?.map(r => (
                        <tr key={r.id}>
                          <td className="mono">{r.employee_id?.slice(0,8)}…</td>
                          <td className="mono">{r.hours}</td>
                          <td style={{color:'var(--text2)'}}>{r.note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {tab === 'advances' && (
                  <table className="table">
                    <thead><tr><th>Дата</th><th>Сотрудник ID</th><th>Сумма</th><th>Примечание</th></tr></thead>
                    <tbody>
                      {detail.advances?.map(r => (
                        <tr key={r.id}>
                          <td className="mono">{r.date?.slice(0,10)}</td>
                          <td className="mono">{r.employee_id?.slice(0,8)}…</td>
                          <td className="mono" style={{color:'var(--red)'}}>{fmt(r.amount)}</td>
                          <td style={{color:'var(--text2)'}}>{r.note || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {tab === 'housing' && (
                  <table className="table">
                    <thead><tr><th>Сотрудник ID</th><th>Сумма</th></tr></thead>
                    <tbody>
                      {detail.housing?.map(r => (
                        <tr key={r.id}>
                          <td className="mono">{r.employee_id?.slice(0,8)}…</td>
                          <td className="mono" style={{color:'var(--yellow)'}}>{fmt(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {tab === 'cash' && (
                  <table className="table">
                    <thead><tr><th>Дата</th><th>Тип</th><th>Описание</th><th>Сумма</th></tr></thead>
                    <tbody>
                      {detail.cash?.map(r => (
                        <tr key={r.id}>
                          <td className="mono">{r.date?.slice(0,10)}</td>
                          <td><span className={`badge ${r.type==='income'?'badge-green':'badge-red'}`}>{r.type==='income'?'Приход':'Расход'}</span></td>
                          <td style={{color:'var(--text2)'}}>{r.description}</td>
                          <td className="mono" style={{color:r.type==='income'?'var(--green)':'var(--red)'}}>{fmt(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {tab === 'expenses' && (
                  <table className="table">
                    <thead><tr><th>Дата</th><th>Категория</th><th>Описание</th><th>Сумма</th></tr></thead>
                    <tbody>
                      {detail.expenses?.map(r => (
                        <tr key={r.id}>
                          <td className="mono">{r.date?.slice(0,10)}</td>
                          <td style={{color:'var(--text2)'}}>{r.category || '—'}</td>
                          <td style={{color:'var(--text3)'}}>{r.description || '—'}</td>
                          <td className="mono" style={{color:'var(--red)'}}>{fmt(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {tab === 'income' && (
                  <table className="table">
                    <thead><tr><th>Дата</th><th>Описание</th><th>Сумма</th></tr></thead>
                    <tbody>
                      {detail.income?.map(r => (
                        <tr key={r.id}>
                          <td className="mono">{r.date?.slice(0,10)}</td>
                          <td style={{color:'var(--text2)'}}>{r.description || '—'}</td>
                          <td className="mono" style={{color:'var(--green)'}}>{fmt(r.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}

                {detail[tab]?.length === 0 && (
                  <div className="empty"><div className="empty-sub">Нет данных за этот период</div></div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
