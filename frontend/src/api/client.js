import axios from "axios";

// All API requests use the backend URL from the frontend environment
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  timeout: 15000,
});

// Identify public authentication requests
function isAuthRequest(config) {
  return ["/user/login", "/user/signup"].includes(config?.url);
}

// Attach the stored JWT to protected requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token && !isAuthRequest(config)) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Do not set Content-Type globally:
  // Axios handles JSON, and the browser sets FormData boundaries
  return config;
});

// Clear an invalid session and return the user to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !isAuthRequest(error.config)
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");

      if (window.location.pathname !== "/login") {
        window.location.replace("/login?session=expired");
      }
    }

    // Let each screen display validation, rate-limit and other errors
    return Promise.reject(error);
  }
);

export default api;