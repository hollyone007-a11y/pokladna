import { useState, useEffect } from 'react';
import { api } from '../api/index.js';

export default function Objects() {
  const [objects, setObjects] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name:'', address:'' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => api.objects.list().then(setObjects);
  useEffect(() => { load(); }, []);

  const set = k => e => setForm(f => ({...f, [k]: e.target.value}));

  const openCreate = () => { setForm({ name:'', address:'' }); setError(''); setModal('create'); };
  const openEdit = (obj) => { setForm(obj); setError(''); setModal('edit'); };

  const save = async () => {
    setSaving(true); setError('');
    try {
      if (modal === 'create') await api.objects.create(form);
      else await api.objects.update(form.id, form);
      setModal(null); load();
    } catch(e) { setError(e.message); } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Удалить объект? Все связанные данные останутся.')) return;
    try { await api.objects.delete(id); load(); } catch(e) { alert(e.message); }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Объекты</div>
          <div className="page-sub">Управление рабочими объектами</div>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>+ Добавить объект</button>
      </div>

      <div className="grid grid-2" style={{maxWidth:800}}>
        {objects.map(obj => (
          <div className="card" key={obj.id} style={{display:'flex',flexDirection:'column',gap:12}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
              <div>
                <div style={{fontSize:18,fontWeight:700,letterSpacing:'-0.3px'}}>{obj.name}</div>
                <div style={{fontSize:13,color:'var(--text3)',marginTop:3}}>{obj.address || 'Адрес не указан'}</div>
              </div>
              <div style={{display:'flex',gap:8}}>
                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(obj)}>✎</button>
                <button className="btn btn-danger btn-sm" onClick={() => del(obj.id)}>✕</button>
              </div>
            </div>
            <div style={{fontSize:12,color:'var(--text3)',fontFamily:'var(--mono)'}}>
              ID: {obj.id.slice(0,8)}… · Создан: {new Date(obj.created_at).toLocaleDateString('ru')}
            </div>
          </div>
        ))}

        {objects.length === 0 && (
          <div className="empty" style={{gridColumn:'span 2'}}>
            <div className="empty-icon">⬟</div>
            <div className="empty-text">Объектов нет</div>
            <div className="empty-sub">Добавьте первый рабочий объект</div>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{modal === 'create' ? 'Новый объект' : 'Редактировать объект'}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="field">
                <label className="label">Название *</label>
                <input className="input" placeholder="Объект 1" value={form.name} onChange={set('name')} />
              </div>
              <div className="field">
                <label className="label">Адрес</label>
                <input className="input" placeholder="ул. Примерная, 1" value={form.address} onChange={set('address')} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(null)}>Отмена</button>
              <button className="btn btn-primary" onClick={save} disabled={saving || !form.name}>
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
