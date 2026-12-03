// ==========================================
// API BASE URL
// ==========================================

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "https://expensewise-backend-usg8.onrender.com/api";
// ==========================================
// COMMON API REQUEST FUNCTION
// ==========================================

async function request(endpoint, options = {}) {
  try {
    const token = localStorage.getItem("expensewise_token");

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Token ${token}` } : {}),
        ...options.headers,
      },
    });

    // Handle responses that contain no JSON body
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const firstError = data ? Object.values(data).flat()[0] : null;

      throw new Error(
        typeof firstError === "string"
          ? firstError
          : `Request failed with status ${response.status}`,
      );
    }

    return data;
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Cannot connect to the backend. Check that Django is running.",
      );
    }

    throw error;
  }
}

// ==========================================
// AUTHENTICATION API FUNCTIONS
// ==========================================

// Register a new user
export async function registerUser(userData) {
  return request("/accounts/register/", {
    method: "POST",
    body: JSON.stringify(userData),
  });
}

// Log in an existing user
export async function loginUser(credentials) {
  return request("/accounts/login/", {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

// Log out the current user
export async function logoutUser(token) {
  const response = await fetch(`${API_BASE_URL}/accounts/logout/`, {
    method: "POST",
    headers: {
      Authorization: `Token ${token}`,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.detail || "Logout failed.");
  }

  return data;
}

// ==========================================
// CATEGORY API FUNCTIONS
// ==========================================

// Get all categories
export const getCategories = () => request("/categories/");

// Delete a category
export const deleteCategory = (id) =>
  request(`/categories/${id}/`, { method: "DELETE" });

// Create a new category
export const createCategory = (category) =>
  request("/categories/", {
    method: "POST",
    body: JSON.stringify(category),
  });

// ==========================================
// EXPENSE API FUNCTIONS
// ==========================================

// Get all expenses
export const getExpenses = () => request("/expenses/");

// Create a new expense
export const createExpense = (expense) =>
  request("/expenses/", {
    method: "POST",
    body: JSON.stringify(expense),
  });

// Update an existing expense
export const updateExpense = (id, expense) =>
  request(`/expenses/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(expense),
  });

// Delete an expense
export const deleteExpense = (id) =>
  request(`/expenses/${id}/`, {
    method: "DELETE",
  });

// ==========================================
// BUDGET API FUNCTIONS
// ==========================================

// Get all budgets
export const getBudgets = () => request("/budgets/");

// Create a new budget
export const createBudget = (budget) =>
  request("/budgets/", {
    method: "POST",
    body: JSON.stringify(budget),
  });

// Update an existing budget
export const updateBudget = (id, budget) =>
  request(`/budgets/${id}/`, {
    method: "PATCH",
    body: JSON.stringify(budget),
  });

// Delete a budget
export const deleteBudget = (id) =>
  request(`/budgets/${id}/`, {
    method: "DELETE",
  });

// ==========================================
// REAL-TIME EXPENSE NOTIFICATIONS
// ==========================================

export function connectExpenseWebSocket(onMessage) {
  let socket = null;
  let stopped = false;
  let retryTimer = null;
  let retryDelay = 2000;

  async function connect() {
    if (stopped) return;

    try {
      // Generate a fresh authentication ticket
      const data = await request("/accounts/websocket-ticket/", {
        method: "POST",
      });

      if (stopped) return;

      const wsBaseURL = API_BASE_URL.replace(/^http/, "ws").replace(
        /\/api\/?$/,
        "",
      );

      socket = new WebSocket(
        `${wsBaseURL}/ws/expenses/?ticket=${encodeURIComponent(data.ticket)}`,
      );

      socket.onopen = () => {
        console.log("Expense WebSocket connected.");
        retryDelay = 2000;
      };

      socket.onmessage = (event) => {
        try {
          onMessage(JSON.parse(event.data));
        } catch (error) {
          console.error("Invalid WebSocket notification:", error);
        }
      };

      socket.onerror = (error) => {
        console.error("WebSocket connection error:", error);
      };

      socket.onclose = () => {
        if (!stopped) {
          console.log("WebSocket disconnected. Reconnecting...");

          retryTimer = setTimeout(connect, retryDelay);
          retryDelay = Math.min(retryDelay * 2, 30000);
        }
      };
    } catch (error) {
      console.error("Unable to connect to WebSocket:", error);

      if (!stopped) {
        retryTimer = setTimeout(connect, retryDelay);
        retryDelay = Math.min(retryDelay * 2, 30000);
      }
    }
  }

  connect();

  // Cleanup function
  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    socket?.close();
  };
}
