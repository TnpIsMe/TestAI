import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

// Initialize axios default headers from localStorage (call from client lifecycle)
export function initAuthHeadersFromStorage() {
  if (typeof window === 'undefined') return;
  const uid = localStorage.getItem('X-User-Id') || '1';
  const uname = localStorage.getItem('X-User-Name') || 'localuser';
  const urole = localStorage.getItem('X-User-Role') || 'student';
  axios.defaults.headers.common['X-User-Id'] = uid;
  axios.defaults.headers.common['X-User-Name'] = uname;
  axios.defaults.headers.common['X-User-Role'] = urole;
}

export function updateAuthHeaders(id: string, role: string, name: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('X-User-Id', id);
    localStorage.setItem('X-User-Role', role);
    localStorage.setItem('X-User-Name', name);
  }
  axios.defaults.headers.common['X-User-Id'] = id;
  axios.defaults.headers.common['X-User-Role'] = role;
  axios.defaults.headers.common['X-User-Name'] = name;
}

// Ensure axios has auth headers loaded from localStorage when called
function ensureAuthHeaders() {
  if (typeof window === 'undefined') return;
  const uid = localStorage.getItem('X-User-Id') || '1';
  const uname = localStorage.getItem('X-User-Name') || 'localuser';
  const urole = localStorage.getItem('X-User-Role') || 'student';
  axios.defaults.headers.common['X-User-Id'] = uid;
  axios.defaults.headers.common['X-User-Name'] = uname;
  axios.defaults.headers.common['X-User-Role'] = urole;
}

export const api = {
  // --- 1. CONTENT AGENT: Xử lý tri thức ---
  
  // Phân tích nhanh gợi ý môn học
  analyzeSubject: async (formData: FormData) => {
    return axios.post(`${API_URL}/upload/analyze-subject`, formData, {
      headers: { "Content-Type": "multipart/form-data" }
    });
  },

  // Nạp tài liệu chính thức vào kho lưu trữ RAG
  uploadFile: async (formData: FormData, onProgress?: (percent: number) => void) => {
    return axios.post(`${API_URL}/upload/upload`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      }
    });
  },

  // --- 2. ASSESSMENT, EVALUATION & PROFILING AGENT: Kiểm tra & Đánh giá ---
  
  // Sinh đề thi cá nhân hóa từ RAG (Assessment Agent)
  generateAssessment: async (subject: string) => {
    ensureAuthHeaders();
    const response = await axios.post(`${API_URL}/assessment/generate`, { subject });
    return response.data;
  },

  // Nộp bài để Chấm điểm (Evaluation Agent) & Xếp loại (Profiling Agent)
  submitAssessment: async (submissionData: {
    subject: string,
    answers: { question_id: number, selected_option: string }[],
    duration_seconds: number
  }) => {
    // Backend sẽ tự gọi Evaluation & Profiling Agent để trả về dữ liệu đa chiều
    ensureAuthHeaders();
    const response = await axios.post(`${API_URL}/assessment/submit`, submissionData);
    return response.data;
  },

  // Lấy lịch sử học tập tổng hợp từ Dashboard
  getLearningStats: async () => {
    // Endpoint này tổng hợp dữ liệu từ Profiling (Level) và Evaluation (Effort)
    ensureAuthHeaders();
    const response = await axios.get(`${API_URL}/assessment/history/all`);
    return response.data;
  },

  // --- 3. ADAPTIVE AGENT: Lộ trình & Gia sư AI ---

  // Lấy lộ trình "Vá lỗ hổng" (Adaptive Agent sử dụng GROQ_KEY_ADAPTIVE)
  getAdaptiveRoadmap: async (subject: string) => {
    ensureAuthHeaders();
    const response = await axios.get(`${API_URL}/adaptive/recommend/${subject}`);
    return response.data;
  },

  // Chat trực tiếp với Gia sư AI có ngữ cảnh lộ trình
  chatWithTutor: async (chatData: {
    subject: string,
    message: string,
    roadmap_context: string
  }) => {
    ensureAuthHeaders();
    const response = await axios.post(`${API_URL}/adaptive/chat`, chatData);
    return response.data;
  }
};

export default api;

// --- Lesson flow ---
export const startLesson = async (subject: string, numQuestions = 8, topic?: string) => {
  ensureAuthHeaders();
  const body: any = { subject, num_questions: numQuestions };
  if (topic) body.topic = topic;
  const response = await axios.post(`${API_URL}/adaptive/lesson/start`, body);
  return response.data;
};

export const submitLessonAnswer = async (sessionId: string, answer: string) => {
  ensureAuthHeaders();
  const response = await axios.post(`${API_URL}/adaptive/lesson/answer`, { session_id: sessionId, answer });
  return response.data;
};

// --- Upload management (teacher) ---
export const listUploadedDocs = async () => {
  ensureAuthHeaders();
  const response = await axios.get(`${API_URL}/upload/list`);
  return response.data;
};

export const deleteDocument = async (docId: number) => {
  ensureAuthHeaders();
  const response = await axios.delete(`${API_URL}/upload/${docId}`);
  return response.data;
};

export const downloadUrlFor = (storedName: string) => `${API_URL}/upload/download/${storedName}`;