import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { apiRequest } from "../services/api";
import { schoolLogo } from "../assets";

function Card({ title, children, action }) {
  return (
    <section className="panel-card">
      <div className="panel-head">
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function DashboardPanel() {
  const { token, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [chatText, setChatText] = useState("");
  const [chatReply, setChatReply] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [workflowPayload, setWorkflowPayload] = useState("Need leave for exam supervision recovery day.");
  const [workflows, setWorkflows] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");

  const loadData = async () => {
    setError("");
    try {
      const [a, w, n] = await Promise.all([
        apiRequest("/messaging/announcements", "GET", null, token),
        apiRequest("/workflows", "GET", null, token),
        apiRequest("/notifications", "GET", null, token),
      ]);
      setAnnouncements(a);
      setWorkflows(w);
      setNotifications(n);

      try {
        const metrics = await apiRequest("/analytics/dashboard", "GET", null, token);
        setAnalytics(metrics);
      } catch {
        setAnalytics(null);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const runChat = async () => {
    const data = await apiRequest(
      "/chat/query",
      "POST",
      { message: chatText, context: { source: "dashboard" } },
      token
    );
    setChatReply(data);
  };

  const createAnnouncement = async () => {
    await apiRequest(
      "/messaging/announcements",
      "POST",
      {
        title: "Weekly Faculty Reminder",
        content: "Submit department highlights by Friday 5PM.",
        priority: "normal",
        channel: "teachers",
      },
      token
    );
    loadData();
  };

  const createWorkflow = async () => {
    await apiRequest(
      "/workflows",
      "POST",
      {
        type: "leave_request",
        payload: workflowPayload,
      },
      token
    );
    loadData();
  };

  return (
    <main className="dashboard-shell">
      <header className="top-strip">
        <div className="brand-lockup">
          <img src={schoolLogo} alt="Kinshasa Christian School" className="school-logo" />
          <div>
            <p className="eyebrow">Kinshasa Christian School</p>
            <h2>Communication Automation Dashboard</h2>
          </div>
        </div>
        <div className="top-actions">
          <button type="button" className="theme-toggle" onClick={toggleTheme}>
            {isDark ? "Mode clair" : "Mode sombre"}
          </button>
          <button className="secondary" onClick={logout}>
            Deconnexion
          </button>
        </div>
      </header>

      {error && <p className="error-text">{error}</p>}

      <section className="stat-grid">
        <article>
          <p>Announcements</p>
          <h4>{announcements.length}</h4>
        </article>
        <article>
          <p>Active Workflows</p>
          <h4>{workflows.length}</h4>
        </article>
        <article>
          <p>Notifications</p>
          <h4>{notifications.length}</h4>
        </article>
        <article>
          <p>24h Activity</p>
          <h4>{analytics?.events_last_24h ?? "-"}</h4>
        </article>
      </section>

      <section className="panel-grid">
        <Card
          title="AI Chatbot"
          action={
            <button onClick={runChat} disabled={!chatText.trim()}>
              Ask
            </button>
          }
        >
          <textarea
            placeholder="Ask about schedules, meetings, announcements, leave, or reports..."
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
          />
          {chatReply && (
            <div className="result-box">
              <p>
                <strong>Intent:</strong> {chatReply.intent} ({Math.round(chatReply.confidence * 100)}%)
              </p>
              <p>{chatReply.response}</p>
            </div>
          )}
        </Card>

        <Card title="Automated Messaging" action={<button onClick={createAnnouncement}>Send Template</button>}>
          <div className="list-box">
            {announcements.slice(0, 5).map((a) => (
              <article key={a.id} className="list-row">
                <p>{a.title}</p>
                <span>{a.status}</span>
              </article>
            ))}
            {!announcements.length && <p className="subtle">No announcements yet.</p>}
          </div>
        </Card>

        <Card title="Workflow Automation" action={<button onClick={createWorkflow}>Submit Workflow</button>}>
          <textarea value={workflowPayload} onChange={(e) => setWorkflowPayload(e.target.value)} />
          <div className="list-box">
            {workflows.slice(0, 5).map((w) => (
              <article key={w.id} className="list-row">
                <p>
                  {w.type} - {w.status}
                </p>
              </article>
            ))}
          </div>
        </Card>

        <Card title="Internal Notifications" action={<button onClick={loadData}>Refresh</button>}>
          <div className="list-box">
            {notifications.slice(0, 6).map((n) => (
              <article key={n.id} className="list-row">
                <p>{n.title}</p>
                <span>{n.priority}</span>
              </article>
            ))}
            {!notifications.length && <p className="subtle">No notifications yet.</p>}
          </div>
        </Card>

        <Card title="Analytics Dashboard">
          {analytics ? (
            <div className="analytics-block">
              <p>Total events: {analytics.total_events}</p>
              <p>Average response latency: {analytics.average_response_latency_ms} ms</p>
              <div className="dept-grid">
                {analytics.department_activity.map((item) => (
                  <span key={item.department}>
                    {item.department}: {item.events}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p className="subtle">Analytics visible for admin accounts.</p>
          )}
        </Card>
      </section>
    </main>
  );
}
