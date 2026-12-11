import { request } from "./student-api.js";

export const teacherApi = {
  getDashboard: () => request("/api/teacher/dashboard"),
  getProfile: () => request("/api/teacher/profile"),
  getSubjects: () => request("/api/teacher/subjects"),
  updateProfile: (data) => request("/api/teacher/profile", { method: "PUT", body: data }),
  getClasses: () => request("/api/teacher/classes"),
  getClassRoster: (id, params = {}) => {
    const query = new URLSearchParams(params);
    return request(`/api/teacher/classes/${encodeURIComponent(id)}?${query}`);
  },
  getAvailableClasses: () => request("/api/teacher/available-classes"),
  getParticipants: () => request("/api/teacher/participants"),
  getResults: () => request("/api/teacher/results"),
  getExamResults: (id) => request(
    `/api/teacher/exams/${encodeURIComponent(id)}/results`,
  ),
  getExamResultDetail: (examId, studentId) => request(
    `/api/teacher/exams/${encodeURIComponent(examId)}/results/${encodeURIComponent(studentId)}`,
  ),
  getRemedialRequests: () => request("/api/teacher/remedial-requests"),
  updateRemedialRequest: (id, status) => request(
    `/api/teacher/remedial-requests/${encodeURIComponent(id)}`,
    { method: "PUT", body: { status } },
  ),
  scheduleRemedialRequest: (id, examId) => request(
    `/api/teacher/remedial-requests/${encodeURIComponent(id)}/schedule`,
    { method: "POST", body: { examId } },
  ),
  getExams: () => request("/api/teacher/exams"),
  getExam: (id) => request(`/api/teacher/exams/${encodeURIComponent(id)}`),
  getExamActivity: (id) => request(
    `/api/teacher/exams/${encodeURIComponent(id)}/activity`,
  ),
  createExam: (data) => request("/api/teacher/exams", { method: "POST", body: data }),
  updateExam: (id, data) => request(
    `/api/teacher/exams/${encodeURIComponent(id)}`,
    { method: "PUT", body: data },
  ),
  updateExamToken: (id, code) => request(
    `/api/teacher/exams/${encodeURIComponent(id)}/token`,
    { method: "PUT", body: { code } },
  ),
  deleteExam: (id) => request(
    `/api/teacher/exams/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  ),
  publishExam: (id, data) => request(
    `/api/teacher/exams/${encodeURIComponent(id)}/publish`,
    { method: "POST", body: data },
  ),
  getAnalytics: (id) => request(
    `/api/teacher/exams/${encodeURIComponent(id)}/analytics`,
  ),
};
