import { useState, useEffect } from 'react';
import { api } from '../api/index.js';
import { fmt } from '../context/PeriodContext.jsx';

const EMPTY = { name:'', hourly_rate:'', housing_cost:'', object_id:'', phone:'', notes:'' };

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [objects, setObjects] = useState([]);
  const [tab, setTab] = useState('active');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    Promise.all([api.employees.list({status: tab}), api.objects.list()])
      .then(([e, o]) => { setEmployees(e); setObjects(o); })
      .finally(() => setLoading(false));
  };

  useEffect(load, [tab]);

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}));

  const openCreate = () => { setForm(EMPTY); setError(''); setModal('create'); };
  const openEdit = (emp) => { setForm({...emp, object_id: emp.object_id || ''}); setError(''); setModal('edit'); };

  const save = async () => {
    setSaving(true); setError('');
    try {
      if (modal === 'create') await api.employees.create(form);
      else await api.employees.update(form.id, form);
      setModal(null); load();
    } catch(e) { setError(e.message); } finally { setSaving(false); }
  };

  const archive = async (id) => {
    if (!confirm('Перевести в архив?')) return;
    await api.employees.archive(id); load();
  };
  const restore = async (id) => { await api.employees.restore(id); load(); };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Сотрудники</div>
          <div className="page-sub">{employees.length} записей</div>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>＋ Добавить</button>
      </div>
      <div className="tabs">
        {['active','archive'].map(t => (
          <button key={t} className={`tab ${tab===t?'active':''}`} onClick={() => setTab(t)}>
            {t === 'active' ? 'Активные' : 'Архив'}
          </button>
        ))}
      </div>
      <div className="card" style={{padding:0}}>
        {loading ? <div className="loading-wrap"><div className="spinner"/></div> : employees.length === 0 ? (
          <div className="empty"><div className="empty-icon">◈</div><div className="empty-text">Нет сотрудников</div></div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Имя</th><th>Ставка</th><th>Жильё</th><th>Объект</th><th>Телефон</th><th>Статус</th><th></th></tr></thead>
              <tbody>
                {employees.map(e => (
                  <tr key={e.id}>
                    <td style={{fontWeight:600}}>{e.name}</td>
                    <td className="mono">{fmt(e.hourly_rate)} руб/ч</td>
                    <td className="mono">{fmt(e.housing_cost)} руб</td>
                    <td style={{color:'var(--text2)'}}>{e.object_name || '—'}</td>
                    <td style={{color:'var(--text2)'}}>{e.phone || '—'}</td>
                    <td><span className={`badge ${e.status==='active'?'badge-green':'badge-gray'}`}>{e.status==='active'?'Активен':'Архив'}</span></td>
                    <td>
                      <div style={{display:'flex',gap:6}}>
                        <button className="btn btn-ghost btn-sm" onClick={() => openEdit(e)}>✎</button>
                        {e.status === 'active'
                          ? <button className="btn btn-danger btn-sm" onClick={() => archive(e.id)}>Архив</button>
                          : <button className="btn btn-success btn-sm" onClick={() => restore(e.id)}>Восстановить</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{modal==='create'?'Новый сотрудник':'Редактировать'}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="field"><label className="label">Имя *</label>
                <input className="input" value={form.name} onChange={set('name')} placeholder="Иван Петров" /></div>
              <div className="grid grid-2">
                <div className="field"><label className="label">Ставка (руб/ч) *</label>
                  <input className="input" type="number" value={form.hourly_rate} onChange={set('hourly_rate')} /></div>
                <div className="field"><label className="label">Жильё (руб/мес)</label>
                  <input className="input" type="number" value={form.housing_cost} onChange={set('housing_cost')} /></div>
              </div>
              <div className="field"><label className="label">Объект</label>
                <select className="select" value={form.object_id} onChange={set('object_id')}>
                  <option value="">— Не выбран —</option>
                  {objects.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select></div>
              <div className="field"><label className="label">Телефон</label>
                <input className="input" value={form.phone||''} onChange={set('phone')} placeholder="+7 999 123-45-67" /></div>
              <div className="field"><label className="label">Примечания</label>
                <textarea className="textarea" value={form.notes||''} onChange={set('notes')} rows={2} /></div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Отмена</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
