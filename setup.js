import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Employees from './pages/Employees.jsx';
import Timesheets from './pages/Timesheets.jsx';
import Salary from './pages/Salary.jsx';
import Advances from './pages/Advances.jsx';
import Housing from './pages/Housing.jsx';
import Cash from './pages/Cash.jsx';
import Expenses from './pages/Expenses.jsx';
import Income from './pages/Income.jsx';
import MonthClose from './pages/MonthClose.jsx';
import Archive from './pages/Archive.jsx';
import Logs from './pages/Logs.jsx';
import Objects from './pages/Objects.jsx';
import CustomModule from './pages/CustomModule.jsx';
import ModuleBuilder from './pages/ModuleBuilder.jsx';
import Profile from './pages/Profile.jsx';

const Guard = ({ children, admin }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-wrap"><div className="spinner"/></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
};

export default function App() {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-wrap"><div className="spinner"/></div>;
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/" element={<Guard><Layout /></Guard>}>
        <Route index element={<Dashboard />} />
        <Route path="profile" element={<Profile />} />
        <Route path="employees" element={<Guard admin><Employees /></Guard>} />
        <Route path="objects" element={<Guard admin><Objects /></Guard>} />
        <Route path="timesheets" element={<Guard admin><Timesheets /></Guard>} />
        <Route path="salary" element={<Guard admin><Salary /></Guard>} />
        <Route path="advances" element={<Guard admin><Advances /></Guard>} />
        <Route path="housing" element={<Guard admin><Housing /></Guard>} />
        <Route path="cash" element={<Guard admin><Cash /></Guard>} />
        <Route path="expenses" element={<Guard admin><Expenses /></Guard>} />
        <Route path="income" element={<Guard admin><Income /></Guard>} />
        <Route path="month-close" element={<Guard admin><MonthClose /></Guard>} />
        <Route path="archive" element={<Archive />} />
        <Route path="logs" element={<Guard admin><Logs /></Guard>} />
        <Route path="module-builder" element={<Guard admin><ModuleBuilder /></Guard>} />
        <Route path="modules/:moduleId" element={<Guard admin><CustomModule /></Guard>} />
      </Route>
    </Routes>
  );
}
