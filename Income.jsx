import { useState, useEffect } from 'react';
import { api } from '../api/client.js';
import { Modal, ConfirmModal, fmt, Spinner, Empty, fmtDate, Badge } from '../components/UI.jsx';

export default function Cash() {
  const [data, setData] = useState({ records: [], totals: {} });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [objects, setObjects] = useState([]);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ type: 'income', amount: '', description: '', date: new Date().toISOString().slice(0,10), object_id: '' });

  const load = async () => {
    setLoading(true);
    const [d, o] = await Promise.all([
      api.cash.list(filter !== 'all' ? `?type=${filter}` : ''),
      api.objects.list(),
    ]);
    setData(d); setObjects(o);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filter]);

  const submit = async (e) => {
    e.preventDefault();
    await api.cash.create(form);
    setModal(false); load();
  };

  const balance = parseFloat(data.totals?.total_income || 0) - parseFloat(data.totals?.total_expense || 0);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Касса</h1>
          <p className="page-subtitle">Баланс: <b style={{ color: balance >= 0 ? 'var(--green)' : 'var(--red)' }}>{fmt(balance)} Kč</b></p>
        </div>
        <div className="flex gap-2 items-center">
          <select className="form-input" style={{ width: 140 }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">Все</option>
            <option value="income">Приход</option>
            <option value="expense">Расход</option>
          </select>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ Запись</button>
        </div>
      </div>

      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', maxWidth: 600, marginBottom: 20 }}>
        <div className="stat-card">
          <div className="stat-label">Приход</div>
          <div className="stat-value green">{fmt(data.totals?.total_income)} Kč</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Расход</div>
          <div className="stat-value red">{fmt(data.totals?.total_expense)} Kč</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Баланс</div>
          <div className={`stat-value ${balance >= 0 ? 'green' : 'red'}`}>{fmt(balance)} Kč</div>
        </div>
      </div>

      {loading ? <Spinner /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Тип</th><th>Дата</th><th>Описание</th><th>Объект</th><th>Сумма</th><th></th></tr></thead>
            <tbody>
              {data.records.length === 0 && <tr><td colSpan={6}><Empty title="Записей нет" /></td></tr>}
              {data.records.map(r => (
                <tr key={r.id}>
                  <td>
                    <Badge type={r.type === 'income' ? 'green' : 'red'}>
                      {r.type === 'income' ? '↑ Приход' : '↓ Расход'}
                    </Badge>
                  </td>
                  <td className="td-dim">{fmtDate(r.date)}</td>
                  <td>{r.description}</td>
                  <td className="td-dim">{r.object_name || '—'}</td>
                  <td className="td-mono" style={{ color: r.type === 'income' ? 'var(--green)' : 'var(--red)', fontWeight: 600 }}>
                    {r.type === 'income' ? '+' : '-'}{fmt(r.amount)} Kč
                  </td>
                  <td>
                    <button className="btn-icon" onClick={() => setConfirm({ id: r.id, text: `Удалить запись?` })}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <Modal title="Новая запись" onClose={() => setModal(false)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setModal(false)}>Отмена</button>
            <button className="btn btn-primary" onClick={submit}>Добавить</button>
          </>}>
          <div className="tabs">
            <button className={`tab ${form.type === 'income' ? 'active' : ''}`} onClick={() => setForm({...form, type:'income'})}>↑ Приход</button>
            <button className={`tab ${form.type === 'expense' ? 'active' : ''}`} onClick={() => setForm({...form, type:'expense'})}>↓ Расход</button>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Сумма (Kč)</label>
              <input className="form-input" type="number" value={form.amount}
                onChange={e => setForm({...form, amount: e.target.value})} required />
            </div>
            <div className="form-group">
              <label className="form-label">Дата</label>
              <input className="form-input" type="date" value={form.date}
                onChange={e => setForm({...form, date: e.target.value})} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Описание</label>
            <input className="form-input" value={form.description}
              onChange={e => setForm({...form, description: e.target.value})} required />
          </div>
          <div className="form-group">
            <label className="form-label">Объект</label>
            <select className="form-input" value={form.object_id} onChange={e => setForm({...form, object_id: e.target.value})}>
              <option value="">Не выбран</option>
              {objects.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
        </Modal>
      )}

      {confirm && (
        <ConfirmModal title="Удалить запись" text={confirm.text}
          onConfirm={async () => { await api.cash.delete(confirm.id); setConfirm(null); load(); }}
          onClose={() => setConfirm(null)} />
      )}
    </div>
  );
}
