import api from '../../constants/API/axiosInstance';

// Chargeback API for the logged-in merchant (backend: /chargebacks/my). The merchant is identified by the login, so no
// merchant id is ever sent. A merchant cannot raise a chargeback; it only reads its cases and replies to them.
const BASE = '/chargebacks/my';

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== null && v !== undefined && v !== ''));
const data = (p) => p.then((r) => r.data);

export const myChargebackApi = {
  summary: () => data(api.get(`${BASE}/summary`)),
  list: (params) => data(api.get(BASE, { params: clean(params) })),
  get: (id) => data(api.get(`${BASE}/${id}`)),
  /** Marks the case as opened, so the "new update" badge goes away. */
  seen: (id) => api.post(`${BASE}/${id}/seen`),
  reply: (id, message, files = []) => {
    const form = new FormData();
    form.append('data', new Blob([JSON.stringify({ message })], { type: 'application/json' }));
    files.forEach((f) => form.append('files', f));
    return data(api.post(`${BASE}/${id}/reply`, form, { headers: { 'Content-Type': 'multipart/form-data' } }));
  },
  download: async (caseId, attachment) => {
    const res = await api.get(`${BASE}/${caseId}/attachments/${attachment.id}`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = attachment.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
};
