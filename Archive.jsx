import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/index.js';

const FIELD_TYPES = [
  { value: 'text', label: 'Текст' },
  { value: 'number', label: 'Число' },
  { value: 'date', label: 'Дата' },
  { value: 'select', label: 'Список' },
];

const EMPTY_FIELD = { key: '', label: '', type: 'text', options: '' };

export default function ModuleBuilder() {
  const navigate = useNavigate();
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: '', icon: '📦', description: '', link_to: 'employee', affects_salary: false, salary_effect: 'deduction', salary_field: '' });
  const [fields, setFields] = useState([{ ...EMPTY_FIELD }]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => api.modules.list().then(setModules).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const addField = () => setFields(f => [...f, { ...EMPTY_FIELD, key: `field_${Date.now()}` }]);
  const updateField = (i, k, v) => setFields(f => f.map((fld, idx) => idx === i ? { ...fld, [k]: v } : fld));
  const removeField = (i) => setFields(f => f.filter((_, idx) => idx !== i));

  const save = async () => {
    if (!form.name) { setError('Укажите название модуля'); return; }
    if (fields.some(f => !f.key || !f.label)) { setError('Заполните ключ и название для всех полей'); return; }
    setSaving(true); setError('');
    try {
      const created = await api.modules.create({ ...form, fields });
      setModal(false);
      navigate(`/modules/${created.id}`);
    } catch(e) { setError(e.message); } finally { setSaving(false); }
  };

  const del = async (id, name) => {
    if (!confirm(`Удалить модуль "${name}" и все записи?`)) return;
    await api.modules.delete(id);
    load();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Конструктор модулей</div>
          <div className="page-sub">Создавайте кастомные блоки без кода</div>
        </div>
        <button className="btn btn-primary" onClick={() => {
          setForm({ name:'', icon:'📦', description:'', link_to:'employee', affects_salary:false, salary_effect:'deduction', salary_field:'' });
          setFields([{ key:'', label:'', type:'text', options:'' }]);
          setError('');
          setModal(true);
        }}>
          + Новый модуль
        </button>
      </div>

      {loading ? <div className="loading-wrap"><div className="spinner"/></div> : (
        modules.length === 0 ? (
          <div className="card">
            <div className="empty">
              <div className="empty-icon">⊕</div>
              <div className="empty-text">Нет кастомных модулей</div>
              <div className="empty-sub">Создайте первый модуль — например «Штрафы», «Бонусы», «Техника»</div>
            </div>
          </div>
        ) : (
          <div className="grid grid-3">
            {modules.map(m => (
              <div className="card" key={m.id} style={{cursor:'pointer'}} onClick={() => navigate(`/modules/${m.id}`)}>
                <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:12}}>
                  <div style={{fontSize:32}}>{m.icon}</div>
                  <button className="btn btn-danger btn-sm" onClick={e => { e.stopPropagation(); del(m.id, m.name); }}>✕</button>
                </div>
                <div style={{fontSize:17,fontWeight:700,letterSpacing:'-0.3px'}}>{m.name}</div>
                <div style={{fontSize:13,color:'var(--text3)',marginTop:4}}>{m.description || 'Без описания'}</div>
                <div style={{display:'flex',gap:6,marginTop:12,flexWrap:'wrap'}}>
                  <span className="badge badge-blue">{(m.fields||[]).length} полей</span>
                  <span className="badge badge-gray">→ {m.link_to === 'employee' ? 'сотрудник' : 'объект'}</span>
                  {m.affects_salary && <span className="badge badge-yellow">{m.salary_effect === 'deduction' ? '−' : '+'} зарплата</span>}
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal modal-lg" style={{maxHeight:'90vh',overflowY:'auto'}}>
            <div className="modal-header">
              <div className="modal-title">Новый модуль</div>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}

              <div className="grid grid-2">
                <div className="field">
                  <label className="label">Название *</label>
                  <input className="input" placeholder="Штрафы / Бонусы / Техника" value={form.name} onChange={e => setForm(f=>({...f,name:e.target.value}))} />
                </div>
                <div className="field">
                  <label className="label">Иконка (эмодзи)</label>
                  <input className="input" placeholder="📦" value={form.icon} onChange={e => setForm(f=>({...f,icon:e.target.value}))} />
                </div>
              </div>

              <div className="field">
                <label className="label">Описание</label>
                <input className="input" placeholder="Для чего этот модуль" value={form.description} onChange={e => setForm(f=>({...f,description:e.target.value}))} />
              </div>

              <div className="grid grid-2">
                <div className="field">
                  <label className="label">Привязка записей к</label>
                  <select className="select" value={form.link_to} onChange={e => setForm(f=>({...f,link_to:e.target.value}))}>
                    <option value="employee">Сотруднику</option>
                    <option value="object">Объекту</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">Влияние на зарплату</label>
                  <select className="select" value={form.affects_salary ? '1':'0'} onChange={e => setForm(f=>({...f,affects_salary:e.target.value==='1'}))}>
                    <option value="0">Не влияет</option>
                    <option value="1">Влияет на зарплату</option>
                  </select>
                </div>
              </div>

              {form.affects_salary && (
                <div className="grid grid-2">
                  <div className="field">
                    <label className="label">Тип влияния</label>
                    <select className="select" value={form.salary_effect} onChange={e => setForm(f=>({...f,salary_effect:e.target.value}))}>
                      <option value="deduction">Вычет (−) из зарплаты</option>
                      <option value="bonus">Бонус (+) к зарплате</option>
                    </select>
                  </div>
                  <div className="field">
                    <label className="label">Числовое поле с суммой</label>
                    <select className="select" value={form.salary_field} onChange={e => setForm(f=>({...f,salary_field:e.target.value}))}>
                      <option value="">— Выбрать поле —</option>
                      {fields.filter(f=>f.type==='number').map(f => <option key={f.key} value={f.key}>{f.label || f.key}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div style={{borderTop:'1px solid var(--border)',paddingTop:16,marginTop:4}}>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
                  <div className="section-title" style={{margin:0}}>Поля модуля</div>
                  <button className="btn btn-secondary btn-sm" onClick={addField}>+ Поле</button>
                </div>

                {fields.map((f, i) => (
                  <div key={i} style={{background:'var(--bg3)',borderRadius:'var(--radius)',padding:12,marginBottom:8}}>
                    <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr auto',gap:8,alignItems:'flex-end'}}>
                      <div className="field" style={{margin:0}}>
                        <label className="label">Ключ (латиница)</label>
                        <input className="input" placeholder="penalty_amount" value={f.key}
                          onChange={e => updateField(i,'key',e.target.value.replace(/[^a-z0-9_]/g,''))} />
                      </div>
                      <div className="field" style={{margin:0}}>
                        <label className="label">Название</label>
                        <input className="input" placeholder="Сумма штрафа" value={f.label} onChange={e => updateField(i,'label',e.target.value)} />
                      </div>
                      <div className="field" style={{margin:0}}>
                        <label className="label">Тип</label>
                        <select className="select" value={f.type} onChange={e => updateField(i,'type',e.target.value)}>
                          {FIELD_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                      </div>
                      <button className="btn btn-danger btn-sm" onClick={() => removeField(i)} style={{marginBottom:0}}>✕</button>
                    </div>
                    {f.type === 'select' && (
                      <div className="field" style={{marginTop:8,marginBottom:0}}>
                        <label className="label">Варианты (через запятую)</label>
                        <input className="input" placeholder="Вариант 1, Вариант 2, Вариант 3" value={f.options}
                          onChange={e => updateField(i,'options',e.target.value)} />
                      </div>
                    )}
                  </div>
                ))}

                {fields.length === 0 && (
                  <div className="alert alert-warning">Добавьте хотя бы одно поле</div>
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setModal(false)}>Отмена</button>
              <button className="btn btn-primary" onClick={save} disabled={saving}>
                {saving ? 'Создание...' : 'Создать модуль'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
