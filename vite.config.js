const BASE = '/api';

const headers = () => {
  const t = localStorage.getItem('token');
  return { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) };
};

const req = async (method, path, body) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: headers(),
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
};

export const api = {
  get: (p) => req('GET', p),
  post: (p, b) => req('POST', p, b),
  put: (p, b) => req('PUT', p, b),
  del: (p) => req('DELETE', p),

  auth: {
    login: (b) => req('POST', '/auth/login', b),
    register: (b) => req('POST', '/auth/register', b),
    me: () => req('GET', '/auth/me'),
    updateMe: (b) => req('PUT', '/auth/me', b),
  },
  employees: {
    list: (q = '') => req('GET', `/employees${q}`),
    get: (id) => req('GET', `/employees/${id}`),
    create: (b) => req('POST', '/employees', b),
    update: (id, b) => req('PUT', `/employees/${id}`, b),
    archive: (id) => req('POST', `/employees/${id}/archive`),
    restore: (id) => req('POST', `/employees/${id}/restore`),
    delete: (id) => req('DELETE', `/employees/${id}`),
  },
  objects: {
    list: () => req('GET', '/objects'),
    create: (b) => req('POST', '/objects', b),
    update: (id, b) => req('PUT', `/objects/${id}`, b),
    delete: (id) => req('DELETE', `/objects/${id}`),
  },
  timesheets: {
    list: (q = '') => req('GET', `/timesheets${q}`),
    save: (b) => req('POST', '/timesheets', b),
    update: (id, b) => req('PUT', `/timesheets/${id}`, b),
    delete: (id) => req('DELETE', `/timesheets/${id}`),
  },
  advances: {
    list: (q = '') => req('GET', `/advances${q}`),
    create: (b) => req('POST', '/advances', b),
    delete: (id) => req('DELETE', `/advances/${id}`),
  },
  housing: {
    list: (q = '') => req('GET', `/housing${q}`),
    calculate: (b) => req('POST', '/housing/calculate', b),
    update: (id, b) => req('PUT', `/housing/${id}`, b),
  },
  salary: {
    list: (q = '') => req('GET', `/salary${q}`),
    calculate: (b) => req('POST', '/salary/calculate', b),
  },
  cash: {
    list: (q = '') => req('GET', `/cash${q}`),
    create: (b) => req('POST', '/cash', b),
    delete: (id) => req('DELETE', `/cash/${id}`),
  },
  expenses: {
    list: (q = '') => req('GET', `/expenses${q}`),
    create: (b) => req('POST', '/expenses', b),
    delete: (id) => req('DELETE', `/expenses/${id}`),
  },
  income: {
    list: (q = '') => req('GET', `/income${q}`),
    create: (b) => req('POST', '/income', b),
    delete: (id) => req('DELETE', `/income/${id}`),
  },
  months: {
    status: () => req('GET', '/months/status'),
    close: (b) => req('POST', '/months/close', b),
    archive: () => req('GET', '/months/archive'),
    getArchive: (m, y) => req('GET', `/months/archive/${m}/${y}`),
  },
  customModules: {
    list: () => req('GET', '/custom-modules'),
    create: (b) => req('POST', '/custom-modules', b),
    update: (id, b) => req('PUT', `/custom-modules/${id}`, b),
    delete: (id) => req('DELETE', `/custom-modules/${id}`),
    records: (mid, q = '') => req('GET', `/custom-modules/${mid}/records${q}`),
    createRecord: (mid, b) => req('POST', `/custom-modules/${mid}/records`, b),
    updateRecord: (mid, id, b) => req('PUT', `/custom-modules/${mid}/records/${id}`, b),
    deleteRecord: (mid, id) => req('DELETE', `/custom-modules/${mid}/records/${id}`),
  },
  dashboard: {
    get: (q = '') => req('GET', `/dashboard${q}`),
  },
  logs: {
    list: (q = '') => req('GET', `/logs${q}`),
  },
};
