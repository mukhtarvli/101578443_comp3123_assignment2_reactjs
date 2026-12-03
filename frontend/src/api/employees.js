import api from "./client";

// Get all employees belonging to the logged-in user
export async function getEmployees() {
  const response = await api.get("/emp/employees");
  return response.data.employees;
}

// Search through the backend API
export async function searchEmployees({ department, position }) {
  const params = {};

  if (department?.trim()) {
    params.department = department.trim();
  }

  if (position?.trim()) {
    params.position = position.trim();
  }

  // Clearing both search fields returns the full list
  if (Object.keys(params).length === 0) {
    return getEmployees();
  }

  const response = await api.get("/emp/employees/search", {
    params,
  });

  return response.data.employees;
}

// Get one employee
export async function getEmployee(id) {
  const response = await api.get(
    `/emp/employees/${encodeURIComponent(id)}`
  );

  return response.data.employee;
}

// Create an employee using JSON or FormData
export async function createEmployee(data) {
  const response = await api.post("/emp/employees", data);
  return response.data.employee;
}

// Update an employee using JSON or FormData
export async function updateEmployee(id, data) {
  const response = await api.put(
    `/emp/employees/${encodeURIComponent(id)}`,
    data
  );

  return response.data.employee;
}

// Use the required DELETE query parameter format
export async function deleteEmployee(id) {
  await api.delete("/emp/employees", {
    params: { eid: id },
  });

  // A successful deletion returns 204 with no response body
}