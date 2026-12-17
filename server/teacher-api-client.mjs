export class TeacherApiError extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status; }
}

export async function askVirtualTeacher(request, fetchImpl = globalThis.fetch) {
  const response = await fetchImpl('/api/teacher/chat', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
  });
  let payload;
  try { payload = await response.json(); } catch { throw new TeacherApiError('invalid_server_response', response.status); }
  if (!response.ok) throw new TeacherApiError(payload.error || 'teacher_unavailable', response.status);
  if (typeof payload.answer !== 'string' || !payload.answer.trim()) throw new TeacherApiError('invalid_server_response', 502);
  return payload;
}
