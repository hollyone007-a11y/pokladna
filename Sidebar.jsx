import { useState, useEffect } from 'react';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';
import { api } from '../api/index.js';

const today = () => new Date().toISOString().slice(0, 10);

export default function Advances() {
  const { month, year } = usePeriod();
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ employee_id: '', amount: '', date: today(), note: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([api.advances.list({ month, year }), api.employees.list({ status: 'active' })])
      .then(([r, e]) => { setRecords(r); setEmployees(e); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [month, year]);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const save = async () => {
    setSaving(true); setError('');
    try {
      await api.advances.create({ ...form, month, year });
      setModal(false); load();
    } catch(e) { setError(e.message); } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Удалить аванс?')) return;
    await api.advances.delete(id); load();
  };

  const total = records.reduce((s, r) => s + parseFloat(r.amount), 0);

  return (
    <div>
      <div className="page-header">
        <div><div className="page-title">Авансы</div><div className="page-sub">{MONTHS_RU[month-1]} {year}</div></div>
        <button className="btn btn-primary" onClick={() => { setForm({ employee_id: '', amount: '', date: today(), note: '' }); setError(''); setModal(true); }}>＋ Выдать аванс</button>
      </div>
      <div className="stat-card red" style={{marginBottom:20, maxWidth:300}}>
        <div className="stat-label">Итого за месяц</div>
        <div className="stat-value red mono">{fmt(total)}</div>
        <div className="stat-sub">{records.length} выплат</div>
      </div>
      <div className="card" style={{padding:0}}>
        {loading ? <div className="loading-wrap"><div className="spinner"/></div> : records.length === 0 ? (
          <div className="empty"><div className="empty-icon">◐</div><div className="empty-text">Нет авансов</div></div>
        ) : (
          <table className="table">
            <thead><tr><th>Сотрудник</th><th>Дата</th><th>Сумма</th><th>Примечание</th><th></th></tr></thead>
            <tbody>
              {records.map(r => (
                <tr key={r.id}>
                  <td style={{fontWeight:600}}>{r.employee_name}</td>
                  <td className="mono">{r.date?.slice(0,10)}</td>
                  <td className="mono" style={{color:'var(--red)',fontWeight:600}}>{fmt(r.amount)}</td>
                  <td style={{color:'var(--text2)'}}>{r.note || '—'}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>✕</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {modal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Выдать аванс</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="field"><label className="label">Сотрудник *</label>
                <select className="select" value={form.employee_id} onChange={set('employee_id')}>
                  <option value="">— Выбрать —</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select></div>
              <div className="grid grid-2">
                <div className="field"><label className="label">Сумма *</label>
                  <input className="input" type="number" value={form.amount} onChange={set('amount')} /></div>
                <div className="field"><label className="label">Дата *</label>
                  <input className="input" type="date" value={form.date} onChange={set('date')} /></div>
              </div>
              <div className="field"><label className="label">Примечание</label>
                <input className="input" value={form.note} onChange={set('note')} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Отмена</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? 'Сохранение...' : 'Выдать'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
