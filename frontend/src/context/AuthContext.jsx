import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import api from "../api/client";

const AuthContext = createContext(null);

// Read the saved user without crashing if the stored JSON is invalid
function readStoredUser() {
  try {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    localStorage.getItem("token")
  );

  const [user, setUser] = useState(readStoredUser);

  // Keep session state synchronized when another tab logs in or out
  useEffect(() => {
    function syncSession(event) {
      if (
        event.key === "token" ||
        event.key === "user" ||
        event.key === null
      ) {
        setToken(localStorage.getItem("token"));
        setUser(readStoredUser());
      }
    }

    window.addEventListener("storage", syncSession);

    return () => {
      window.removeEventListener("storage", syncSession);
    };
  }, []);

  // Accept either { username, password } or { email, password }
  async function login(credentials) {
    const response = await api.post("/user/login", credentials);

    const {
      token: receivedToken,
      user: receivedUser,
    } = response.data;

    if (!receivedToken || !receivedUser) {
      throw new Error("Login failed. Please try again.");
    }

    // Store the session so it survives a page refresh
    localStorage.setItem("token", receivedToken);
    localStorage.setItem("user", JSON.stringify(receivedUser));

    setToken(receivedToken);
    setUser(receivedUser);

    return receivedUser;
  }

  // Registration does not automatically log the user in
  async function signup(details) {
    const response = await api.post("/user/signup", details);
    return response.data;
  }

  // Remove both the saved session and React state
  function logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(token),
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Read authentication state from any component inside AuthProvider
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}