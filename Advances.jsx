import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/index.js';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';

const FIELD_TYPES = [
  { value: 'text', label: 'Текст' },
  { value: 'number', label: 'Число' },
  { value: 'date', label: 'Дата' },
  { value: 'select', label: 'Список' },
];

function DynInput({ field, value, onChange }) {
  if (field.type === 'select') {
    const opts = (field.options || '').split(',').map(o => o.trim()).filter(Boolean);
    return (
      <select className="select" value={value || ''} onChange={e => onChange(e.target.value)}>
        <option value="">— Выбрать —</option>
        {opts.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  }
  return (
    <input
      className="input"
      type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : 'text'}
      placeholder={field.label}
      value={value || ''}
      onChange={e => onChange(e.target.value)}
    />
  );
}

export default function CustomModule() {
  const { moduleId } = useParams();
  const navigate = useNavigate();
  const { month, year } = usePeriod();

  const [mod, setMod] = useState(null);
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [objects, setObjects] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [linkId, setLinkId] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [editMod, setEditMod] = useState(false);
  const [modForm, setModForm] = useState({});
  const [fieldsEdit, setFieldsEdit] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const [mods, recs, emps, objs] = await Promise.all([
        api.modules.list(),
        api.modules.records(moduleId, { month, year }),
        api.employees.list({ status: 'active' }),
        api.objects.list(),
      ]);
      const found = mods.find(m => m.id === moduleId);
      if (!found) { navigate('/'); return; }
      setMod(found);
      setRecords(recs);
      setEmployees(emps);
      setObjects(objs);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [moduleId, month, year]);

  const openCreate = () => {
    const init = {};
    (mod.fields || []).forEach(f => { init[f.key] = ''; });
    setForm(init);
    setLinkId('');
    setError('');
    setModal('create');
  };

  const openEdit = (rec) => {
    setForm({ ...rec.data });
    setLinkId(rec.employee_id || rec.object_id || '');
    setError('');
    setModal({ type: 'edit', rec });
  };

  const save = async () => {
    setSaving(true); setError('');
    try {
      const payload = {
        data: form,
        month,
        year,
        ...(mod.link_to === 'employee' ? { employee_id: linkId || null } : { object_id: linkId || null }),
      };
      if (modal === 'create') await api.modules.createRecord(moduleId, payload);
      else await api.modules.updateRecord(moduleId, modal.rec.id, { data: form });
      setModal(null);
      load();
    } catch(e) { setError(e.message); } finally { setSaving(false); }
  };

  const del = async (id) => {
    if (!confirm('Удалить запись?')) return;
    await api.modules.deleteRecord(moduleId, id);
    load();
  };

  const openEditMod = () => {
    setModForm({ name: mod.name, icon: mod.icon, description: mod.description, affects_salary: mod.affects_salary, salary_effect: mod.salary_effect, salary_field: mod.salary_field, link_to: mod.link_to });
    setFieldsEdit(JSON.parse(JSON.stringify(mod.fields || [])));
    setEditMod(true);
  };

  const addField = () => {
    setFieldsEdit(f => [...f, { key: `field_${Date.now()}`, label: '', type: 'text', options: '' }]);
  };

  const updateField = (idx, k, v) => {
    setFieldsEdit(f => f.map((fld, i) => i === idx ? { ...fld, [k]: v } : fld));
  };

  const removeField = (idx) => {
    setFieldsEdit(f => f.filter((_, i) => i !== idx));
  };

  const saveMod = async () => {
    setSaving(true);
    try {
      await api.modules.update(moduleId, { ...modForm, fields: fieldsEdit });
      setEditMod(false);
      load();
    } catch(e) { alert(e.message); } finally { setSaving(false); }
  };

  const delMod = async () => {
    if (!confirm(`Удалить модуль "${mod.name}" и все его записи?`)) return;
    await api.modules.delete(moduleId);
    navigate('/');
  };

  if (loading) return <div className="loading-wrap"><div className="spinner"/></div>;
  if (!mod) return null;

  const fields = mod.fields || [];
  const linkList = mod.link_to === 'employee' ? employees : objects;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">{mod.icon} {mod.name}</div>
          <div className="page-sub">
            {MONTHS_RU[month-1]} {year}
            {mod.affects_salary && <span className="badge badge-yellow" style={{marginLeft:8}}>Влияет на зарплату</span>}
          </div>
        </div>
        <div style={{display:'flex',gap:8}}>
          <button className="btn btn-secondary" onClick={openEditMod}>⚙ Настройки</button>
          <button className="btn btn-danger btn-sm" onClick={delMod}>✕ Удалить модуль</button>
          <button className="btn btn-primary" onClick={openCreate}>+ Добавить</button>
        </div>
      </div>

      <div className="card">
        {records.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">{mod.icon}</div>
            <div className="empty-text">Записей нет</div>
            <div className="empty-sub">Добавьте первую запись в модуль</div>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  {mod.link_to === 'employee' ? <th>Сотрудник</th> : <th>Объект</th>}
                  {fields.map(f => <th key={f.key}>{f.label}</th>)}
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {records.map(rec => (
                  <tr key={rec.id}>
                    <td style={{fontWeight:600,color:'var(--text2)'}}>
                      {rec.employee_name || rec.object_name || '—'}
                    </td>
                    {fields.map(f => (
                      <td key={f.key} className={f.type === 'number' ? 'mono' : ''}>
                        {f.type === 'number' ? fmt(rec.data[f.key] || 0) : (rec.data[f.key] || '—')}
                      </td>
                    ))}
                    <td style={{display:'flex',gap:6}}>
                      <button className="btn btn-ghost btn-sm" onClick={() => openEdit(rec)}>✎</button>
                      <button className="btn btn-danger btn-sm" onClick={() => del(rec.id)}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">{modal === 'create' ? `Новая запись — ${mod.name}` : `Редактировать запись`}</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              {modal === 'create' && (
                <div className="field">
                  <label className="label">{mod.link_to === 'employee' ? 'Сотрудник' : 'Объект'}</label>
                  <select className="select" value={linkId} onChange={e => setLinkId(e.target.value)}>
                    <option value="">— Не привязан —</option>
                    {linkList.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                  </select>
                </div>
              )}
              {fields.map(f => (
                <div className="field" key={f.key}>
                  <label className="label">{f.label}</label>
                  <DynInput field={f} value={form[f.key]} onChange={v => setForm(fm => ({...fm, [f.key]: v}))} />
                </div>
              ))}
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

      {editMod && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditMod(false)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <div className="modal-title">Настройки модуля</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditMod(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="grid grid-2">
                <div className="field">
                  <label className="label">Название</label>
                  <input className="input" value={modForm.name || ''} onChange={e => setModForm(f=>({...f,name:e.target.value}))} />
                </div>
                <div className="field">
                  <label className="label">Иконка (эмодзи)</label>
                  <input className="input" value={modForm.icon || ''} onChange={e => setModForm(f=>({...f,icon:e.target.value}))} />
                </div>
              </div>
              <div className="field">
                <label className="label">Привязка записей к</label>
                <select className="select" value={modForm.link_to || 'employee'} onChange={e => setModForm(f=>({...f,link_to:e.target.value}))}>
                  <option value="employee">Сотруднику</option>
                  <option value="object">Объекту</option>
                </select>
              </div>
              <div className="field">
                <label className="label">Влияние на зарплату</label>
                <select className="select" value={modForm.affects_salary ? '1' : '0'} onChange={e => setModForm(f=>({...f,affects_salary:e.target.value==='1'}))}>
                  <option value="0">Не влияет</option>
                  <option value="1">Влияет</option>
                </select>
              </div>
              {modForm.affects_salary && (
                <div className="grid grid-2">
                  <div className="field">
                    <label className="label">Тип влияния</label>
                    <select className="select" value={modForm.salary_effect || 'deduction'} onChange={e => setModForm(f=>({...f,salary_effect:e.target.value}))}>
                      <option value="deduction">Вычет (−)</option>
                      <option value="bonus">Бонус (+)</option>
                    </select>
                  </div>
                  <div className="field">
                    <label className="label">Поле с суммой</label>
                    <select className="select" value={modForm.salary_field || ''} onChange={e => setModForm(f=>({...f,salary_field:e.target.value}))}>
                      <option value="">— Выбрать поле —</option>
                      {fieldsEdit.filter(f=>f.type==='number').map(f => <option key={f.key} value={f.key}>{f.label}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div style={{marginTop:8}}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:10}}>
                  <div className="section-title" style={{margin:0}}>Поля модуля</div>
                  <button className="btn btn-secondary btn-sm" onClick={addField}>+ Добавить поле</button>
                </div>
                {fieldsEdit.map((f, i) => (
                  <div key={i} style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr auto',gap:8,marginBottom:8,alignItems:'flex-end'}}>
                    <div className="field" style={{margin:0}}>
                      <label className="label">Ключ</label>
                      <input className="input" placeholder="field_key" value={f.key} onChange={e => updateField(i,'key',e.target.value)} />
                    </div>
                    <div className="field" style={{margin:0}}>
                      <label className="label">Название</label>
                      <input className="input" placeholder="Название" value={f.label} onChange={e => updateField(i,'label',e.target.value)} />
                    </div>
                    <div className="field" style={{margin:0}}>
                      <label className="label">Тип</label>
                      <select className="select" value={f.type} onChange={e => updateField(i,'type',e.target.value)}>
                        {FIELD_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                    <button className="btn btn-danger btn-sm" onClick={() => removeField(i)}>✕</button>
                    {f.type === 'select' && (
                      <div className="field" style={{gridColumn:'span 4',margin:0}}>
                        <label className="label">Варианты (через запятую)</label>
                        <input className="input" placeholder="Вариант 1, Вариант 2" value={f.options || ''} onChange={e => updateField(i,'options',e.target.value)} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setEditMod(false)}>Отмена</button>
              <button className="btn btn-primary" onClick={saveMod} disabled={saving}>
                {saving ? 'Сохранение...' : 'Сохранить'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
