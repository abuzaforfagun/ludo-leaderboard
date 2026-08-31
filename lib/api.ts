async function request(path: string, options?: RequestInit) {
  const res = await fetch(path, { ...options, credentials: 'include' })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error ?? 'Request failed')
  return data
}

export const api = {
  auth: {
    signup: (username: string, password: string) =>
      request('/api/auth/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }),
    login: (username: string, password: string) =>
      request('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) }),
    logout: () => request('/api/auth/logout', { method: 'POST' }),
    me: () => request('/api/auth/me'),
  },
  leaderboards: {
    list: () => request('/api/leaderboards'),
    create: (name: string) =>
      request('/api/leaderboards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) }),
    join: (code: string) =>
      request('/api/leaderboards/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }),
    get: (id: string) => request(`/api/leaderboards/${id}`),
    members: (id: string) => request(`/api/leaderboards/${id}/members`),
    rankings: (id: string, period: string) => request(`/api/leaderboards/${id}/rankings?period=${period}`),
    matches: (id: string) => request(`/api/leaderboards/${id}/matches`),
    submitMatch: (id: string, payload: object) =>
      request(`/api/leaderboards/${id}/matches`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }),
    battleships: {
      list: (id: string) => request(`/api/leaderboards/${id}/battleships`),
      create: (id: string, user1_id: string, user2_id: string) =>
        request(`/api/leaderboards/${id}/battleships`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user1_id, user2_id }) }),
      get: (id: string, bsId: string, period: string) =>
        request(`/api/leaderboards/${id}/battleships/${bsId}?period=${period}`),
      report: (id: string, bsId: string, type: 'weekly' | 'monthly') =>
        request(`/api/leaderboards/${id}/battleships/${bsId}/report?type=${type}`),
    },
  },
}
