import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import objectRoutes from './routes/objects.js';
import timesheetRoutes from './routes/timesheets.js';
import advanceRoutes from './routes/advances.js';
import housingRoutes from './routes/housing.js';
import salaryRoutes from './routes/salary.js';
import cashRoutes from './routes/cash.js';
import { expRouter, incRouter } from './routes/financials.js';
import monthRoutes from './routes/months.js';
import customModuleRoutes from './routes/customModules.js';
import { dashRouter, logsRouter } from './routes/dashboard.js';

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || '*', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/objects', objectRoutes);
app.use('/api/timesheets', timesheetRoutes);
app.use('/api/advances', advanceRoutes);
app.use('/api/housing', housingRoutes);
app.use('/api/salary', salaryRoutes);
app.use('/api/cash', cashRoutes);
app.use('/api/expenses', expRouter);
app.use('/api/income', incRouter);
app.use('/api/months', monthRoutes);
app.use('/api/custom-modules', customModuleRoutes);
app.use('/api/dashboard', dashRouter);
app.use('/api/logs', logsRouter);

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Backend running on :${PORT}`));
