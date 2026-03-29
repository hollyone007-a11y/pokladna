import { useState, useEffect } from 'react';
import { api } from '../api/client.js';
import { Modal, PeriodSelector, fmt, Spinner, Empty } from '../components/UI.jsx';
import { usePeriod, MONTHS } from '../context/PeriodContext.jsx';

export default function Housing() {
  const { month, year, setMonth, setYear } = usePeriod();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [calcModal, setCalcModal] = useState(false);
  const [totalCost, setTotalCost] = useState('');

  const load = async () => {
    setLoading(true);
    const data = await api.housing.list(`?month=${month}&year=${year}`);
    setRecords(data);
    setLoading(false);
  };

  useEffect(() => { load(); }, [month, year]);

  const calculate = async () => {
    if (!totalCost) return;
    await api.housing.calculate({ month, year, total_cost: parseFloat(totalCost) });
    setCalcModal(false); load();
  };

  const total = records.reduce((s, r) => s + parseFloat(r.amount || 0), 0);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Жильё</h1>
          <p className="page-subtitle">{MONTHS[month-1]} {year} · {records.length} жильцов · {fmt(total)} Kč</p>
        </div>
        <div className="flex gap-2 items-center">
          <PeriodSelector month={month} year={year} onChange={(m,y) => { setMonth(m); setYear(y); }} />
          <button className="btn btn-primary" onClick={() => setCalcModal(true)}>Рассчитать жильё</button>
        </div>
      </div>

      {loading ? <Spinner /> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Сотрудник</th><th>Сумма</th></tr></thead>
            <tbody>
              {records.length === 0 && <tr><td colSpan={2}><Empty title="Нет данных. Нажмите «Рассчитать жильё»" /></td></tr>}
              {records.map(r => (
                <tr key={r.id}>
                  <td><b>{r.employee_name}</b></td>
                  <td className="td-mono" style={{ color: 'var(--yellow)' }}>{fmt(r.amount)} Kč</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {calcModal && (
        <Modal title="Расчёт жилья" onClose={() => setCalcModal(false)}
          footer={<>
            <button className="btn btn-secondary" onClick={() => setCalcModal(false)}>Отмена</button>
            <button className="btn btn-primary" onClick={calculate}>Рассчитать</button>
          </>}>
          <p style={{ color: 'var(--text2)', marginBottom: 16, fontSize: 14 }}>
            Введите общую стоимость жилья. Сумма будет поровну разделена между всеми активными сотрудниками.
          </p>
          <div className="form-group">
            <label className="form-label">Общая стоимость (Kč)</label>
            <input className="form-input" type="number" value={totalCost}
              onChange={e => setTotalCost(e.target.value)} placeholder="Например: 50000" />
          </div>
        </Modal>
      )}
    </div>
  );
}
