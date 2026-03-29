import { useState, useEffect } from 'react';
import { api } from '../api/index.js';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';

const CATS = ['Материалы','Транспорт','Аренда','Коммунальные','Зарплата','Прочее'];

export default function Expenses() {
  const { month, year } = usePeriod();
  const [rows, setRows] = useState([]);
  const [objects, setObjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ object_id:'', amount:'', category:'', description:'', date: new Date().toISOString().slice(0,10) });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const from = `${year}-${String(month).padStart(2,'0')}-01`;
  const to = new Date(year, month, 0).toISOString().slice(0,10);

  const load = () => {
    setLoading(true);
    Promise.all([api.expenses.list({ from, to }), api.objects.list()])
      .then(([e, o]) => { setRows(e); setObjects(o); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [month, year]);

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}));

  const save = async () => {
    setSaving(true); setError('');
    try {
      await api.expenses.create({ ...form, amount: parseFloat(form.amount) });
      setModal(false); load();
    } catch(e) { setError(e.message); } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Удалить запись?')) return;
    await api.expenses.delete(id); load();
  };

  const total = rows.reduce((s, r) => s + parseFloat(r.amount), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Расходы</div>
          <div className="page-sub">{MONTHS_RU[month-1]} {year}</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ object_id:'', amount:'', category:'', description:'', date: new Date().toISOString().slice(0,10) }); setError(''); setModal(true); }}>
          + Добавить
        </button>
      </div>

      <div className="grid grid-3" style={{marginBottom:24}}>
        <div className="stat-card red">
          <div className="stat-label">Итого расходов</div>
          <div className="stat-value red mono">{fmt(total)}</div>
          <div className="stat-sub">{rows.length} записей</div>
        </div>
        {objects.map(obj => {
          const objTotal = rows.filter(r => r.object_id === obj.id).reduce((s,r) => s+parseFloat(r.amount),0);
          return (
            <div className="stat-card" key={obj.id}>
              <div className="stat-label">{obj.name}</div>
              <div className="stat-value mono">{fmt(objTotal)}</div>
              <div className="stat-sub">расходов</div>
            </div>
          );
        })}
      </div>

      <div className="card">
        {loading ? <div className="loading-wrap"><div className="spinner"/></div> : (
          rows.length === 0 ? (
            <div className="empty"><div className="empty-icon">▽</div><div className="empty-text">Расходов нет</div><div className="empty-sub">Добавьте первую запись</div></div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Дата</th><th>Категория</th><th>Описание</th><th>Объект</th><th className="text-right">Сумма</th><th></th></tr>
                </thead>
                <tbody>
                  {rows.map(r => (
                    <tr key={r.id}>
                      <td className="mono">{r.date?.slice(0,10)}</td>
                      <td><span className="badge badge-red">{r.category || '—'}</span></td>
                      <td style={{color:'var(--text2)'}}>{r.description || '—'}</td>
                      <td style={{color:'var(--text3)'}}>{r.object_name || '—'}</td>
                      <td className="mono text-right" style={{color:'var(--red)'}}>{fmt(r.amount)}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={4} style={{fontWeight:700,fontSize:12,color:'var(--text3)',textTransform:'uppercase',padding:'12px 14px'}}>Итого</td>
                    <td className="mono text-right" style={{fontWeight:800,color:'var(--red)',padding:'12px 14px'}}>{fmt(total)}</td>
                    <td/>
                  </tr>
                </tfoot>
              </table>
            </div>
          )
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Новый расход</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="field">
                <label className="label">Сумма *</label>
                <input className="input" type="number" placeholder="0.00" value={form.amount} onChange={set('amount')} />
              </div>
              <div className="field">
                <label className="label">Категория</label>
                <select className="select" value={form.category} onChange={set('category')}>
                  <option value="">— Выбрать —</option>
                  {CATS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label">Описание</label>
                <input className="input" placeholder="Описание расхода" value={form.description} onChange={set('description')} />
              </div>
              <div className="field">
                <label className="label">Объект</label>
                <select className="select" value={form.object_id} onChange={set('object_id')}>
                  <option value="">— Все объекты —</option>
                  {objects.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label">Дата</label>
                <input className="input" type="date" value={form.date} onChange={set('date')} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Отмена</button>
              <button className="btn btn-primary" onClick={save} disabled={saving || !form.amount}>
                {saving ? <><div className="spinner" style={{width:14,height:14}}/> Сохранение</> : 'Добавить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
