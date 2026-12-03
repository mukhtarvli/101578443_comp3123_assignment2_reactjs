import { Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Employees from "./pages/Employees";

function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>Please use the navigation above to continue.</p>
    </main>
  );
}

export default function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route path="/" element={<Navigate to="/employees" replace />} />

        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/employees" element={<Employees />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}