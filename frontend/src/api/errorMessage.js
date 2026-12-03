// Convert an Axios error into a message suitable for the UI
export function getErrorMessage(error) {
  // No response: network problem, timeout or unavailable backend
  if (!error.response) {
    if (error.code === "ECONNABORTED") {
      return "The request took too long. Please try again.";
    }

    return "Unable to connect to the server. Please try again.";
  }

  const { status, data } = error.response;

  // Show individual backend validation messages
  if (status === 400 && Array.isArray(data?.details)) {
    const messages = data.details
      .map((detail) => detail.message)
      .filter((message) => typeof message === "string");

    if (messages.length > 0) {
      return [...new Set(messages)].join(" ");
    }
  }

  if (status === 429) {
    return "Too many attempts. Please wait before trying again.";
  }

  // Keep unexpected server errors friendly
  if (status >= 500) {
    return "Something went wrong on the server. Please try again later.";
  }

  // Our backend returns safe error messages for expected failures
  if (typeof data?.error === "string") {
    return data.error;
  }

  switch (status) {
    case 400:
      return "Please check the information you entered.";
    case 401:
      return "Please log in again.";
    case 403:
      return "You do not have permission to access this employee.";
    case 404:
      return "The requested information could not be found.";
    case 409:
      return "This username or email is already registered.";
    case 413:
      return "Profile picture must be 2 MB or smaller.";
    default:
      return "The request could not be completed. Please try again.";
  }
}