import api from './api';

export async function fetchApplications({ status, search, sort } = {}) {
  const params = {};
  if (status && status !== 'All') params.status = status;
  if (search && search.trim()) params.search = search.trim();
  if (sort) params.sort = sort;

  const { data } = await api.get('/applications', { params });
  return data.applications;
}

export async function fetchApplicationStats() {
  const { data } = await api.get('/applications/stats');
  return {
    total: data.total,
    countsByStatus: data.countsByStatus,
    upcomingDeadlines: data.upcomingDeadlines,
  };
}

export async function createApplication(payload) {
  const { data } = await api.post('/applications', payload);
  return data.application;
}

export async function updateApplication(id, payload) {
  const { data } = await api.patch(`/applications/${id}`, payload);
  return data.application;
}

export async function deleteApplication(id) {
  const { data } = await api.delete(`/applications/${id}`);
  return data;
}
