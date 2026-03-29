import { useState, useEffect } from 'react';
import { api } from '../api/index.js';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';

export default function Income() {
  const { month, year } = usePeriod();
  const [rows, setRows] = useState([]);
  const [objects, setObjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ object_id:'', amount:'', description:'', date: new Date().toISOString().slice(0,10) });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [filterObj, setFilterObj] = useState('');

  const from = `${year}-${String(month).padStart(2,'0')}-01`;
  const to = new Date(year, month, 0).toISOString().slice(0,10);

  const load = () => {
    setLoading(true);
    Promise.all([api.income.list({ from, to }), api.objects.list()])
      .then(([e, o]) => { setRows(e); setObjects(o); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [month, year]);

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}));

  const save = async () => {
    setSaving(true); setError('');
    try {
      await api.income.create({ ...form, amount: parseFloat(form.amount) });
      setModal(false); load();
    } catch(e) { setError(e.message); } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Удалить запись?')) return;
    await api.income.delete(id); load();
  };

  const filtered = filterObj ? rows.filter(r => r.object_id === filterObj) : rows;
  const total = filtered.reduce((s, r) => s + parseFloat(r.amount), 0);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Доходы</div>
          <div className="page-sub">{MONTHS_RU[month-1]} {year}</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ object_id:'', amount:'', description:'', date: new Date().toISOString().slice(0,10) }); setError(''); setModal(true); }}>
          + Добавить
        </button>
      </div>

      <div className="grid grid-3" style={{marginBottom:24}}>
        <div className="stat-card green">
          <div className="stat-label">Итого доходов</div>
          <div className="stat-value green mono">{fmt(rows.reduce((s,r)=>s+parseFloat(r.amount),0))}</div>
          <div className="stat-sub">{rows.length} записей</div>
        </div>
        {objects.map(obj => {
          const t = rows.filter(r => r.object_id === obj.id).reduce((s,r)=>s+parseFloat(r.amount),0);
          return (
            <div className="stat-card" key={obj.id} style={{cursor:'pointer'}} onClick={() => setFilterObj(filterObj === obj.id ? '' : obj.id)}>
              <div className="stat-label">{obj.name}</div>
              <div className="stat-value green mono">{fmt(t)}</div>
              <div className="stat-sub">{filterObj === obj.id ? '← сбросить фильтр' : 'нажми для фильтра'}</div>
            </div>
          );
        })}
      </div>

      {filterObj && (
        <div className="alert alert-info" style={{marginBottom:16}}>
          Фильтр: {objects.find(o=>o.id===filterObj)?.name}
          <button className="btn btn-ghost btn-sm" onClick={() => setFilterObj('')} style={{marginLeft:'auto'}}>✕ Сбросить</button>
        </div>
      )}

      <div className="card">
        {loading ? <div className="loading-wrap"><div className="spinner"/></div> : (
          filtered.length === 0 ? (
            <div className="empty"><div className="empty-icon">△</div><div className="empty-text">Доходов нет</div><div className="empty-sub">Добавьте первую запись</div></div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Дата</th><th>Описание</th><th>Объект</th><th className="text-right">Сумма</th><th></th></tr>
                </thead>
                <tbody>
                  {filtered.map(r => (
                    <tr key={r.id}>
                      <td className="mono">{r.date?.slice(0,10)}</td>
                      <td style={{color:'var(--text2)'}}>{r.description || '—'}</td>
                      <td><span className="badge badge-green">{r.object_name || 'Общее'}</span></td>
                      <td className="mono text-right" style={{color:'var(--green)',fontWeight:700}}>{fmt(r.amount)}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} style={{fontWeight:700,fontSize:12,color:'var(--text3)',textTransform:'uppercase',padding:'12px 14px'}}>Итого</td>
                    <td className="mono text-right" style={{fontWeight:800,color:'var(--green)',padding:'12px 14px'}}>{fmt(total)}</td>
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
              <div className="modal-title">Новый доход</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="field">
                <label className="label">Сумма *</label>
                <input className="input" type="number" placeholder="0.00" value={form.amount} onChange={set('amount')} />
              </div>
              <div className="field">
                <label className="label">Описание</label>
                <input className="input" placeholder="Источник дохода" value={form.description} onChange={set('description')} />
              </div>
              <div className="field">
                <label className="label">Объект</label>
                <select className="select" value={form.object_id} onChange={set('object_id')}>
                  <option value="">— Не привязан —</option>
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
