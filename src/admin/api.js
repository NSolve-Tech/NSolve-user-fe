const configuredApiUrl = import.meta.env.VITE_API_URL;
const apiBaseUrl = import.meta.env.PROD
  ? ""
  : (configuredApiUrl || "http://localhost:3001").replace(/\/+$/, "");
let activeSchoolId = "";

export function setAdminSchoolId(schoolId) {
  activeSchoolId = schoolId ?? "";
}

function scopeAdminPath(path) {
  if (!activeSchoolId || path === "/api/admin/schools" ||
      path.startsWith("/api/admin/schools/") ||
      path.startsWith("/api/admin/profile") ||
      path.startsWith("/api/admin/school-applications")) return path;
  const [pathname, query = ""] = path.split("?", 2);
  const params = new URLSearchParams(query);
  if (pathname === "/api/admin/results" && params.get("allSchools") === "true") {
    return path;
  }
  if (params.has("schoolId")) return path;
  params.set("schoolId", activeSchoolId);
  return `${pathname}?${params.toString()}`;
}

export async function request(path, { body, ...options } = {}) {
  const response = await fetch(`${apiBaseUrl}${scopeAdminPath(path)}`, {
    credentials: "include",
    ...options,
    headers: {
      ...(body === undefined ? {} : { "content-type": "application/json" }),
      ...options.headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Respons server tidak dapat dibaca.");
  }
  if (!response.ok) throw new Error(payload.error || "Permintaan gagal.");
  return payload;
}

export const adminApi = {
  session: () => request("/api/auth/me"),
  login: (body) => request("/api/auth/login", { method: "POST", body }),
  logout: () => request("/api/auth/logout", { method: "POST", body: {} }),
  schools: () => request("/api/admin/schools"),
  schoolApplications: () => request("/api/admin/school-applications"),
  reviewSchoolApplication: (id, body) => request(
    `/api/admin/school-applications/${encodeURIComponent(id)}/review`,
    { method: "POST", body },
  ),
  approveSchoolApplication: (id) => request(
    `/api/admin/school-applications/${encodeURIComponent(id)}/approve`,
    { method: "POST", body: {} },
  ),
  resendSchoolAdminInvite: (id) => request(
    `/api/admin/school-applications/${encodeURIComponent(id)}/resend-invite`,
    { method: "POST", body: {} },
  ),
  createSchool: (body) => request("/api/admin/schools", { method: "POST", body }),
  updatePlatformSchool: (id, body) => request(
    `/api/admin/schools/${encodeURIComponent(id)}`, { method: "PUT", body },
  ),
  deleteSchool: (id) => request(
    `/api/admin/schools/${encodeURIComponent(id)}`, { method: "DELETE" },
  ),
  users: (role, schoolId) => {
    const params = new URLSearchParams();
    if (role) params.set("role", role);
    if (schoolId) params.set("schoolId", schoolId);
    const query = params.toString();
    return request(`/api/admin/users${query ? `?${query}` : ""}`);
  },
  createUser: (body) => request("/api/admin/users", { method: "POST", body }),
  resetPassword: (id, body) => request(
    `/api/admin/users/${encodeURIComponent(id)}/reset-password`,
    { method: "POST", body },
  ),
  passwordResetLogs: (id) => request(
    `/api/admin/users/${encodeURIComponent(id)}/password-resets`,
  ),
  updateUser: (id, body) => request(`/api/admin/users/${encodeURIComponent(id)}`, { method: "PUT", body }),
  deleteUser: (id) => request(`/api/admin/users/${encodeURIComponent(id)}`, { method: "DELETE" }),
  classes: (schoolId) => request(
    `/api/admin/classes${schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ""}`,
  ),
  saveClass: (id, body, schoolId) => {
    const query = schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : "";
    return request(`/api/admin/classes${id ? `/${encodeURIComponent(id)}` : ""}${query}`, {
      method: id ? "PUT" : "POST", body,
    });
  },
  saveClasses: (classes) => request("/api/admin/classes/bulk", {
    method: "POST", body: { classes },
  }),
  setClassActive: (id, isActive, schoolId) => request(
    `/api/admin/classes/${encodeURIComponent(id)}/status${schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ""}`,
    { method: "PATCH", body: { isActive } },
  ),
  deleteClass: (id, schoolId) => request(
    `/api/admin/classes/${encodeURIComponent(id)}${schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ""}`,
    { method: "DELETE" },
  ),
  subjects: () => request("/api/admin/subjects"),
  saveSubject: (id, body) => request(`/api/admin/subjects${id ? `/${encodeURIComponent(id)}` : ""}`, {
    method: id ? "PUT" : "POST", body,
  }),
  deleteSubject: (id) => request(`/api/admin/subjects/${encodeURIComponent(id)}`, { method: "DELETE" }),
  exams: () => request("/api/admin/exams"),
  results: (allSchools = false) => request(
    `/api/admin/results${allSchools ? "?allSchools=true" : ""}`,
  ),
  updateExamToken: (id, code) => request(
    `/api/admin/exams/${encodeURIComponent(id)}/token`,
    { method: "PUT", body: { code } },
  ),
  school: () => request("/api/admin/school"),
  updateSchool: (body) => request("/api/admin/school", { method: "PUT", body }),
  updateProfile: (body) => request("/api/admin/profile", { method: "PUT", body }),
  activity: ({ examId, offset = 0, limit = 1000, overviewOnly = false } = {}) => {
    const params = new URLSearchParams({ offset: String(offset), limit: String(limit) });
    if (examId) params.set("examId", examId);
    if (overviewOnly) params.set("overviewOnly", "true");
    return request(`/api/admin/exam-activity?${params}`);
  },
  deleteActivity: (eventId) => request(
    `/api/admin/exam-activity/${encodeURIComponent(eventId)}`, { method: "DELETE" },
  ),
  deleteExamActivity: (examId, studentId) => {
    const query = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
    return request(
      `/api/admin/exams/${encodeURIComponent(examId)}/activity${query}`,
      { method: "DELETE" },
    );
  },
};
