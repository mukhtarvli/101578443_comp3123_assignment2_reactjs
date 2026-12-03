import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="site-header">
      <nav className="navbar" aria-label="Main navigation">
        <Link
          className="navbar-brand"
          to={isAuthenticated ? "/employees" : "/login"}
        >
          Employee Manager
        </Link>

        <div className="navbar-links">
          {isAuthenticated ? (
            <>
              <NavLink to="/employees" end>
                Employees
              </NavLink>

              <NavLink to="/employees/add">
                Add Employee
              </NavLink>

              <span className="navbar-user">
                {user?.username}
              </span>

              <button
                type="button"
                className="logout-button"
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/signup">Sign up</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}