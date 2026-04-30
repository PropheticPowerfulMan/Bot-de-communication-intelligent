const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
const IS_DEMO =
  !import.meta.env.VITE_API_URL &&
  typeof window !== "undefined" &&
  window.location.hostname.endsWith("github.io");

const demoState = {
  announcements: [
    {
      id: 1,
      title: "Weekly Faculty Reminder",
      content: "Submit department highlights by Friday 5PM.",
      priority: "normal",
      channel: "teachers",
      status: "sent",
    },
  ],
  workflows: [
    {
      id: 1,
      type: "leave_request",
      payload: "Need leave for exam supervision recovery day.",
      status: "pending",
    },
  ],
  notifications: [
    {
      id: 1,
      title: "Staff meeting moved to 10:00 AM",
      priority: "high",
      read: false,
    },
  ],
};

function demoResponse(path, method, body) {
  if (path === "/auth/login" && method === "POST") {
    if (body?.email === "admin@school.edu" && body?.password === "Admin@123") {
      return { access_token: "demo-admin-token" };
    }
    throw new Error("Invalid demo credentials");
  }

  if (path === "/auth/register" && method === "POST") {
    return { id: 2, ...body };
  }

  if (path === "/messaging/announcements" && method === "GET") {
    return demoState.announcements;
  }

  if (path === "/messaging/announcements" && method === "POST") {
    const announcement = {
      id: Date.now(),
      status: "sent",
      ...body,
    };
    demoState.announcements = [announcement, ...demoState.announcements];
    return announcement;
  }

  if (path === "/workflows" && method === "GET") {
    return demoState.workflows;
  }

  if (path === "/workflows" && method === "POST") {
    const workflow = {
      id: Date.now(),
      status: "pending",
      ...body,
    };
    demoState.workflows = [workflow, ...demoState.workflows];
    return workflow;
  }

  if (path === "/notifications" && method === "GET") {
    return demoState.notifications;
  }

  if (path === "/analytics/dashboard" && method === "GET") {
    return {
      total_events: 128,
      events_last_24h: 23,
      average_response_latency_ms: 420,
      department_activity: [
        { department: "Academics", events: 54 },
        { department: "Administration", events: 39 },
        { department: "Student Affairs", events: 35 },
      ],
    };
  }

  if (path === "/chat/query" && method === "POST") {
    return {
      intent: "school_operations",
      confidence: 0.92,
      response: `Demo response: I can help coordinate "${body?.message || "your request"}" and route it to the right school team.`,
    };
  }

  throw new Error("Demo endpoint unavailable");
}

export async function apiRequest(path, method = "GET", body, token) {
  if (IS_DEMO) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    return demoResponse(path, method, body, token);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || "API request failed");
  }

  return response.json();
}
