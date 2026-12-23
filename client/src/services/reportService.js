import api from './api';

export async function fetchUsageReport(from, to) {
  const response = await api.get('/reports/usage', { params: { from, to } });
  return response.data;
}
