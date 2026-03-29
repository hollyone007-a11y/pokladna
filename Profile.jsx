import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePeriod, MONTHS_RU, fmt } from '../context/PeriodContext.jsx';
import { api } from '../api/index.js';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function Dashboard() {
  const { user } = useAuth();
  const { month, year } = usePeriod();
  const [data, setData] = useState(null);
  const [myData, setMyData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    if (user?.role === 'admin') {
      api.dashboard({ month, year }).then(setData).finally(() => setLoading(false));
    } else if (user?.employee_id) {
      Promise.all([
        api.timesheets.list({ month, year, employee_id: user.employee_id }),
        api.salary.list({ month, year, employee_id: user.employee_id }),
        api.advances.list({ month, year, employee_id: user.employee_id }),
        api.housing.list({ month, year }),
      ]).then(([ts, sal, adv, hs]) => {
        const housing = hs.find(h => h.employee_id === user.employee_id);
        setMyData({ ts: ts[0], sal: sal[0], adv, housing });
      }).finally(() => setLoading(false));
    } else setLoading(false);
  }, [month, year, user]);

  if (loading) return <div className="loading-wrap"><div className="spinner"/></div>;

  if (user?.role !== 'admin') {
    const { ts, sal, adv, housing } = myData || {};
    const totalAdv = adv?.reduce((s, a) => s + parseFloat(a.amount), 0) || 0;
    return (
      <div>
        <div className="page-header">
          <div>
            <div className="page-title">Личный кабинет</div>
            <div className="page-sub">{MONTHS_RU[month-1]} {year}</div>
          </div>
        </div>
        <div className="grid grid-2" style={{gap:16, maxWidth:700}}>
          <div className="stat-card blue">
            <div className="stat-label">Часы</div>
            <div className="stat-value blue mono">{ts?.hours || 0}</div>
            <div className="stat-sub">часов отработано</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Ставка</div>
            <div className="stat-value mono">{fmt(sal?.hourly_rate || user?.hourly_rate || 0)}</div>
            <div className="stat-sub">руб/час</div>
          </div>
          <div className="stat-card red">
            <div className="stat-label">Авансы</div>
            <div className="stat-value red mono">{fmt(totalAdv)}</div>
            <div className="stat-sub">руб выдано</div>
          </div>
          <div className="stat-card yellow">
            <div className="stat-label">Жильё</div>
            <div className="stat-value yellow mono">{fmt(housing?.amount || 0)}</div>
            <div className="stat-sub">руб вычет</div>
          </div>
          <div className="stat-card green" style={{gridColumn:'span 2'}}>
            <div className="stat-label">К выплате</div>
            <div className="stat-value green mono">{fmt(sal?.net || 0)}</div>
            <div className="stat-sub">= {fmt(sal?.gross||0)} − {fmt(totalAdv)} − {fmt(sal?.housing||0)} {sal?.custom_deductions > 0 ? `− ${fmt(sal?.custom_deductions)}` : ''} {sal?.custom_bonuses > 0 ? `+ ${fmt(sal?.custom_bonuses)}` : ''}</div>
          </div>
        </div>
        {adv?.length > 0 && (
          <div className="card" style={{marginTop:24, maxWidth:700}}>
            <div className="section-title">Авансы за месяц</div>
            <table className="table">
              <thead><tr><th>Дата</th><th>Сумма</th><th>Примечание</th></tr></thead>
              <tbody>
                {adv.map(a => (
                  <tr key={a.id}>
                    <td className="mono">{a.date?.slice(0,10)}</td>
                    <td className="mono" style={{color:'var(--red)'}}>{fmt(a.amount)}</td>
                    <td style={{color:'var(--text2)'}}>{a.note || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  const chartData = Array.from({length:12}, (_,i) => {
    const found = data?.monthlyStats?.find(s => parseInt(s.month) === i+1);
    return { name: MONTHS_RU[i].slice(0,3), income: parseFloat(found?.income||0), expense: parseFloat(found?.expense||0) };
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Дашборд</div>
          <div className="page-sub">{MONTHS_RU[month-1]} {year} · Обзор системы</div>
        </div>
      </div>

      <div className="grid grid-4" style={{marginBottom:24}}>
        <div className="stat-card blue">
          <div className="stat-label">Сотрудников</div>
          <div className="stat-value blue">{data?.employees || 0}</div>
          <div className="stat-sub">активных</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Доходы</div>
          <div className="stat-value green mono">{fmt(data?.income || 0)}</div>
          <div className="stat-sub">за период</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Расходы</div>
          <div className="stat-value red mono">{fmt(data?.expenses || 0)}</div>
          <div className="stat-sub">за период</div>
        </div>
        <div className="stat-card" style={data?.profit >= 0 ? {} : {}}>
          <div className="stat-label">Прибыль</div>
          <div className={`stat-value mono ${data?.profit >= 0 ? 'green' : 'red'}`}>{fmt(data?.profit || 0)}</div>
          <div className="stat-sub">за период</div>
        </div>
      </div>

      <div className="grid grid-3" style={{marginBottom:24}}>
        <div className="stat-card">
          <div className="stat-label">ФОТ (к выплате)</div>
          <div className="stat-value yellow mono">{fmt(data?.salary || 0)}</div>
          <div className="stat-sub">за {MONTHS_RU[month-1]}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Авансы</div>
          <div className="stat-value mono" style={{color:'var(--text)'}}>{fmt(data?.advances || 0)}</div>
          <div className="stat-sub">выдано в месяц</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Баланс кассы</div>
          <div className={`stat-value mono ${data?.cashBalance >= 0 ? 'green' : 'red'}`}>{fmt(data?.cashBalance || 0)}</div>
          <div className="stat-sub">общий</div>
        </div>
      </div>

      <div className="grid grid-2" style={{marginBottom:24}}>
        <div className="card">
          <div className="section-title" style={{marginBottom:16}}>Денежный поток {year}</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3a0" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#22d3a0" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="cr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff4d6a" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#ff4d6a" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--text3)" tick={{fontSize:11}} />
              <YAxis stroke="var(--text3)" tick={{fontSize:11}} />
              <Tooltip contentStyle={{background:'var(--bg2)',border:'1px solid var(--border)',borderRadius:8,fontSize:12}} />
              <Area type="monotone" dataKey="income" stroke="#22d3a0" fill="url(#cg)" name="Доходы" />
              <Area type="monotone" dataKey="expense" stroke="#ff4d6a" fill="url(#cr)" name="Расходы" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <div className="section-title" style={{marginBottom:12}}>Последние действия</div>
          {data?.recentLogs?.length === 0 && <div className="empty"><div className="empty-sub">Нет действий</div></div>}
          {data?.recentLogs?.map(log => (
            <div key={log.id} style={{padding:'8px 0', borderBottom:'1px solid var(--border)', display:'flex', gap:10, alignItems:'flex-start'}}>
              <div style={{width:32,height:32,borderRadius:8,background:'var(--bg3)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:13,flexShrink:0}}>
                {log.action === 'CREATE' ? '＋' : log.action === 'UPDATE' ? '✎' : log.action === 'CLOSE_MONTH' ? '⊗' : '✕'}
              </div>
              <div>
                <div style={{fontSize:13,fontWeight:600}}>{log.user_name}</div>
                <div style={{fontSize:12,color:'var(--text3)',fontFamily:'var(--mono)'}}>{log.action} · {log.entity} · {new Date(log.created_at).toLocaleString('ru')}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
