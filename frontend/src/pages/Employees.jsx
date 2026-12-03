import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  searchEmployees,
  deleteEmployee,
} from "../api/employees";
import { getErrorMessage } from "../api/errorMessage";
import { useAuth } from "../context/AuthContext";

// Pictures are served from the backend's /uploads directory
const backendOrigin = new URL(
  import.meta.env.VITE_API_BASE_URL
).origin;

function EmployeePicture({ employee }) {
  const [failed, setFailed] = useState(false);

  const initials =
    `${employee.first_name?.[0] || ""}${employee.last_name?.[0] || ""}`;

  if (!employee.profile_picture || failed) {
    return (
      <span className="avatar-placeholder" aria-label="No profile picture">
        {initials}
      </span>
    );
  }

  return (
    <img
      className="employee-avatar"
      src={`${backendOrigin}${employee.profile_picture}`}
      alt={`${employee.first_name} ${employee.last_name}`}
      width="48"
      height="48"
      style={{ objectFit: "cover", borderRadius: "50%" }}
      onError={() => setFailed(true)}
    />
  );
}

export default function Employees() {
  const { user } = useAuth();

  const [employees, setEmployees] = useState([]);
  const [department, setDepartment] = useState("");
  const [position, setPosition] = useState("");

  // Applied filters change only when Search or Clear is clicked
  const [filters, setFilters] = useState({
    department: "",
    position: "",
  });

  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [reload, setReload] = useState(0);

  const isSearching = Boolean(filters.department || filters.position);

  useEffect(() => {
    let active = true;

    async function loadEmployees() {
      setIsLoading(true);
      setError("");
      setEmployees([]);

      try {
        const results = await searchEmployees(filters);

        // Ignore a response if the filters or session changed
        if (active) {
          setEmployees(results);
        }
      } catch (requestError) {
        if (active) {
          setError(getErrorMessage(requestError));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadEmployees();

    return () => {
      active = false;
    };
  }, [filters, reload, user?._id]);

  function handleSearch(event) {
    event.preventDefault();
    setSuccess("");

    setFilters({
      department: department.trim(),
      position: position.trim(),
    });
  }

  function clearSearch() {
    setDepartment("");
    setPosition("");
    setSuccess("");
    setFilters({ department: "", position: "" });
  }

  async function handleDelete(employee) {
    if (deletingId) return;

    const confirmed = window.confirm(
      `Delete ${employee.first_name} ${employee.last_name}? This cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(employee._id);
    setError("");
    setSuccess("");

    try {
      await deleteEmployee(employee._id);

      setSuccess("Employee deleted successfully.");
      setReload((previous) => previous + 1);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="page-container">
      <div className="page-heading">
        <div>
          <h1>Employees</h1>
          <p>Manage your employees and search by department or position.</p>
        </div>

        <Link to="/employees/add" className="button">
          Add Employee
        </Link>
      </div>

      <form
        className="search-form"
        onSubmit={handleSearch}
        aria-label="Search employees"
      >
        <div className="form-group">
          <label htmlFor="department-search">Department</label>
          <input
            id="department-search"
            type="text"
            value={department}
            onChange={(event) => setDepartment(event.target.value)}
            placeholder="For example, Engineering"
            maxLength={100}
          />
        </div>

        <div className="form-group">
          <label htmlFor="position-search">Position</label>
          <input
            id="position-search"
            type="text"
            value={position}
            onChange={(event) => setPosition(event.target.value)}
            placeholder="For example, Developer"
            maxLength={100}
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || Boolean(deletingId)}
        >
          Search
        </button>

        <button
          type="button"
          onClick={clearSearch}
          disabled={isLoading || Boolean(deletingId)}
        >
          Clear
        </button>
      </form>

      {success && (
        <p className="success-message" role="status">
          {success}
        </p>
      )}

      {error && (
        <div className="error-message" role="alert">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setReload((previous) => previous + 1)}
            disabled={isLoading || Boolean(deletingId)}
          >
            Reload employees
          </button>
        </div>
      )}

      {isLoading ? (
        <p role="status">Loading employees…</p>
      ) : employees.length === 0 ? (
        !error && (
          <p className="empty-state">
            {isSearching
              ? "No employees match your search."
              : "No employees yet. Add your first employee to get started."}
          </p>
        )
      ) : (
        <>
          <p role="status">
            {employees.length} employee
            {employees.length === 1 ? "" : "s"}
            {isSearching ? " found" : ""}
          </p>

          <div
            className="table-wrapper"
            style={{ overflowX: "auto" }}
            role="region"
            aria-label="Employee results"
            tabIndex={0}
          >
            <table className="employee-table">
              <caption>
                {isSearching ? "Search results" : "Your employees"}
              </caption>

              <thead>
                <tr>
                  <th scope="col">Picture</th>
                  <th scope="col">Name</th>
                  <th scope="col">Position</th>
                  <th scope="col">Department</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>

              <tbody>
                {employees.map((employee) => (
                  <tr key={employee._id}>
                    <td>
                      <EmployeePicture
                        key={employee.profile_picture || employee._id}
                        employee={employee}
                      />
                    </td>

                    <td>
                      {employee.first_name} {employee.last_name}
                    </td>
                    <td>{employee.position}</td>
                    <td>{employee.department}</td>

                    <td>
                      <div className="table-actions">
                        <Link to={`/employees/${employee._id}`}>
                          View
                        </Link>{" "}

                        <Link to={`/employees/${employee._id}/edit`}>
                          Edit
                        </Link>{" "}

                        <button
                          type="button"
                          onClick={() => handleDelete(employee)}
                          disabled={Boolean(deletingId)}
                          aria-label={`Delete ${employee.first_name} ${employee.last_name}`}
                        >
                          {deletingId === employee._id
                            ? "Deleting…"
                            : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </main>
  );
}