const BASE = '/api';

const getToken = () => localStorage.getItem('token');

const req = async (method, path, body, params) => {
  const url = new URL(BASE + path, window.location.origin);
  if (params) Object.entries(params).forEach(([k, v]) => v != null && url.searchParams.set(k, v));
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

export const api = {
  auth: {
    login: (b) => req('POST', '/auth/login', b),
    register: (b) => req('POST', '/auth/register', b),
    me: () => req('GET', '/auth/me'),
    updateMe: (b) => req('PUT', '/auth/me', b),
  },
  employees: {
    list: (p) => req('GET', '/employees', null, p),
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
    list: (p) => req('GET', '/timesheets', null, p),
    save: (b) => req('POST', '/timesheets', b),
    update: (id, b) => req('PUT', `/timesheets/${id}`, b),
    delete: (id) => req('DELETE', `/timesheets/${id}`),
  },
  advances: {
    list: (p) => req('GET', '/advances', null, p),
    create: (b) => req('POST', '/advances', b),
    delete: (id) => req('DELETE', `/advances/${id}`),
  },
  housing: {
    list: (p) => req('GET', '/housing', null, p),
    calculate: (b) => req('POST', '/housing/calculate', b),
    update: (id, b) => req('PUT', `/housing/${id}`, b),
  },
  salary: {
    list: (p) => req('GET', '/salary', null, p),
    calculate: (b) => req('POST', '/salary/calculate', b),
  },
  cash: {
    list: (p) => req('GET', '/cash', null, p),
    create: (b) => req('POST', '/cash', b),
    delete: (id) => req('DELETE', `/cash/${id}`),
  },
  expenses: {
    list: (p) => req('GET', '/expenses', null, p),
    create: (b) => req('POST', '/expenses', b),
    delete: (id) => req('DELETE', `/expenses/${id}`),
  },
  income: {
    list: (p) => req('GET', '/income', null, p),
    create: (b) => req('POST', '/income', b),
    delete: (id) => req('DELETE', `/income/${id}`),
  },
  months: {
    status: () => req('GET', '/months/status'),
    close: (b) => req('POST', '/months/close', b),
    archive: () => req('GET', '/months/archive'),
    archiveDetail: (m, y) => req('GET', `/months/archive/${m}/${y}`),
  },
  modules: {
    list: () => req('GET', '/custom-modules'),
    create: (b) => req('POST', '/custom-modules', b),
    update: (id, b) => req('PUT', `/custom-modules/${id}`, b),
    delete: (id) => req('DELETE', `/custom-modules/${id}`),
    records: (mid, p) => req('GET', `/custom-modules/${mid}/records`, null, p),
    createRecord: (mid, b) => req('POST', `/custom-modules/${mid}/records`, b),
    updateRecord: (mid, id, b) => req('PUT', `/custom-modules/${mid}/records/${id}`, b),
    deleteRecord: (mid, id) => req('DELETE', `/custom-modules/${mid}/records/${id}`),
  },
  dashboard: (p) => req('GET', '/dashboard', null, p),
  logs: (p) => req('GET', '/logs', null, p),
};
