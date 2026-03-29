import { useState, useEffect } from 'react';
import { api } from '../api/index.js';

const ACTIONS = { CREATE: '＋', UPDATE: '✎', DELETE: '✕', CLOSE_MONTH: '⊗' };
const ACTION_COLORS = { CREATE: 'badge-green', UPDATE: 'badge-blue', DELETE: 'badge-red', CLOSE_MONTH: 'badge-purple' };

export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [filterEntity, setFilterEntity] = useState('');
  const LIMIT = 50;

  const load = () => {
    setLoading(true);
    api.logs({ limit: LIMIT, offset: page * LIMIT, ...(filterEntity ? { entity: filterEntity } : {}) })
      .then(d => { setLogs(d.logs); setTotal(d.total); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [page, filterEntity]);

  const entities = ['employee', 'timesheet', 'advance', 'housing', 'cash', 'expense', 'income', 'month'];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Журнал событий</div>
          <div className="page-sub">Всего записей: {total}</div>
        </div>
        <select className="select" style={{width:'auto'}} value={filterEntity} onChange={e => { setFilterEntity(e.target.value); setPage(0); }}>
          <option value="">— Все сущности —</option>
          {entities.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
      </div>

      <div className="card">
        {loading ? <div className="loading-wrap"><div className="spinner"/></div> : (
          logs.length === 0 ? (
            <div className="empty"><div className="empty-icon">≡</div><div className="empty-text">Нет записей</div></div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Время</th><th>Пользователь</th><th>Действие</th><th>Сущность</th><th>ID объекта</th></tr>
                </thead>
                <tbody>
                  {logs.map(log => (
                    <tr key={log.id}>
                      <td className="mono" style={{color:'var(--text3)',whiteSpace:'nowrap'}}>
                        {new Date(log.created_at).toLocaleString('ru')}
                      </td>
                      <td style={{fontWeight:600}}>{log.user_name || '—'}</td>
                      <td>
                        <span className={`badge ${ACTION_COLORS[log.action] || 'badge-gray'}`}>
                          {ACTIONS[log.action] || ''} {log.action}
                        </span>
                      </td>
                      <td style={{color:'var(--text2)'}}>{log.entity}</td>
                      <td className="mono" style={{color:'var(--text3)',fontSize:11}}>
                        {log.entity_id?.slice(0,8) || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </div>

      {total > LIMIT && (
        <div style={{display:'flex',alignItems:'center',gap:12,marginTop:16,justifyContent:'center'}}>
          <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => Math.max(0, p-1))} disabled={page === 0}>← Назад</button>
          <span style={{color:'var(--text3)',fontSize:13,fontFamily:'var(--mono)'}}>
            {page * LIMIT + 1}–{Math.min((page+1)*LIMIT, total)} из {total}
          </span>
          <button className="btn btn-secondary btn-sm" onClick={() => setPage(p => p+1)} disabled={(page+1)*LIMIT >= total}>Вперёд →</button>
        </div>
      )}
    </div>
  );
}
