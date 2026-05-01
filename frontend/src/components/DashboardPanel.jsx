import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { apiRequest } from "../services/api";
import { schoolLogo } from "../assets";

const quickPrompts = [
  {
    label: "Annonce",
    text: "Prepare une annonce urgente pour tous les enseignants concernant une reunion demain matin.",
  },
  {
    label: "Conge",
    text: "Je veux demander un conge pour recuperation apres la surveillance des examens.",
  },
  {
    label: "Rapport",
    text: "Aide-moi a preparer un rapport hebdomadaire pour le departement Academics.",
  },
];

const featureGuide = [
  {
    title: "Chatbot IA",
    detail: "Il comprend une demande simple, detecte l'intention et propose la prochaine action.",
  },
  {
    title: "Annonces",
    detail: "Il cree des messages pour enseignants, staff ou toute l'ecole avec niveau de priorite.",
  },
  {
    title: "Workflows",
    detail: "Il transforme une demande interne en circuit de validation, comme conge ou approbation.",
  },
  {
    title: "Notifications",
    detail: "Il centralise les alertes importantes et les rappels envoyes aux utilisateurs.",
  },
  {
    title: "Analytics",
    detail: "Il montre l'activite recente et la performance des communications pour l'administration.",
  },
];

function formatIntent(intent) {
  return intent.replaceAll("_", " ");
}

function EmptyState({ children }) {
  return <p className="mobile-empty">{children}</p>;
}

export default function DashboardPanel() {
  const { token, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState("chat");
  const [chatText, setChatText] = useState("");
  const [chatMessages, setChatMessages] = useState([
    {
      id: "welcome",
      role: "assistant",
      text:
        "Bonjour. Je suis EduSync AI. Demandez-moi de creer une annonce, lancer un workflow, comprendre une notification ou resumer l'activite de l'ecole.",
      intent: "assistant",
      confidence: 1,
      actions: ["show_capabilities"],
    },
  ]);
  const [announcements, setAnnouncements] = useState([]);
  const [workflows, setWorkflows] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");
  const [busyChat, setBusyChat] = useState(false);
  const [announcementForm, setAnnouncementForm] = useState({
    title: "Rappel hebdomadaire",
    content: "Merci d'envoyer les points importants du departement avant vendredi 17h.",
    priority: "normal",
    channel: "teachers",
  });
  const [workflowForm, setWorkflowForm] = useState({
    type: "leave_request",
    payload: "Demande de conge pour recuperation apres surveillance des examens.",
  });

  const unreadCount = useMemo(
    () => notifications.filter((item) => !(item.is_read ?? item.read)).length,
    [notifications]
  );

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

  const askAssistant = async (message = chatText) => {
    const cleanMessage = message.trim();
    if (!cleanMessage) return;

    setBusyChat(true);
    setError("");
    setChatText("");
    const userMessage = { id: `user-${Date.now()}`, role: "user", text: cleanMessage };
    setChatMessages((current) => [...current, userMessage]);

    try {
      const data = await apiRequest(
        "/chat/query",
        "POST",
        { message: cleanMessage, context: { source: "mobile_chat" } },
        token
      );
      setChatMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          text: data.response,
          intent: data.intent,
          confidence: data.confidence,
          actions: data.actions || [],
        },
      ]);
    } catch (err) {
      setError(err.message);
      setChatMessages((current) => [
        ...current,
        {
          id: `error-${Date.now()}`,
          role: "assistant",
          text: "Je n'ai pas pu joindre le service IA. Verifiez que le backend est lance.",
          intent: "error",
          confidence: 0,
          actions: [],
        },
      ]);
    } finally {
      setBusyChat(false);
    }
  };

  const createAnnouncement = async (event) => {
    event.preventDefault();
    await apiRequest("/messaging/announcements", "POST", announcementForm, token);
    await loadData();
    setActiveTab("activity");
  };

  const createWorkflow = async (event) => {
    event.preventDefault();
    await apiRequest("/workflows", "POST", workflowForm, token);
    await loadData();
    setActiveTab("activity");
  };

  const markNotificationRead = async (notificationId) => {
    try {
      const updated = await apiRequest(`/notifications/${notificationId}/read`, "PATCH", null, token);
      setNotifications((current) =>
        current.map((item) => (item.id === notificationId ? { ...item, ...updated } : item))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="mobile-app-shell">
      <section className="phone-frame" aria-label="EduSync AI mobile chatbot">
        <header className="mobile-header">
          <div className="brand-lockup compact">
            <img src={schoolLogo} alt="Kinshasa Christian School" className="school-logo" />
            <div>
              <p className="eyebrow">Kinshasa Christian School</p>
              <h1>EduSync AI</h1>
            </div>
          </div>
          <div className="icon-actions">
            <button type="button" className="icon-button" onClick={toggleTheme} aria-label="Changer le theme">
              {isDark ? "L" : "D"}
            </button>
            <button type="button" className="icon-button" onClick={logout} aria-label="Deconnexion">
              X
            </button>
          </div>
        </header>

        {error && <p className="error-text app-error">{error}</p>}

        <section className="mobile-status">
          <article>
            <span>{announcements.length}</span>
            <p>Annonces</p>
          </article>
          <article>
            <span>{workflows.length}</span>
            <p>Workflows</p>
          </article>
          <article>
            <span>{unreadCount}</span>
            <p>Non lues</p>
          </article>
        </section>

        <div className="mobile-screen">
          {activeTab === "chat" && (
            <section className="chat-view">
              <div className="section-title">
                <div>
                  <p className="eyebrow">Assistant mobile</p>
                  <h2>Que voulez-vous faire ?</h2>
                </div>
                <span>{analytics?.events_last_24h ?? 0} actions 24h</span>
              </div>

              <div className="quick-prompt-row">
                {quickPrompts.map((prompt) => (
                  <button
                    type="button"
                    className="prompt-chip"
                    key={prompt.label}
                    onClick={() => askAssistant(prompt.text)}
                    disabled={busyChat}
                  >
                    {prompt.label}
                  </button>
                ))}
              </div>

              <div className="message-list">
                {chatMessages.map((message) => (
                  <article className={`message-bubble ${message.role}`} key={message.id}>
                    <p>{message.text}</p>
                    {message.role === "assistant" && (
                      <div className="message-meta">
                        <span>{formatIntent(message.intent || "assistant")}</span>
                        <span>{Math.round((message.confidence || 0) * 100)}%</span>
                      </div>
                    )}
                    {message.actions?.length > 0 && (
                      <div className="action-tags">
                        {message.actions.map((action) => (
                          <span key={action}>{formatIntent(action)}</span>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>

              <form
                className="composer"
                onSubmit={(event) => {
                  event.preventDefault();
                  askAssistant();
                }}
              >
                <input
                  placeholder="Ecrivez une demande..."
                  value={chatText}
                  onChange={(event) => setChatText(event.target.value)}
                />
                <button type="submit" disabled={busyChat || !chatText.trim()}>
                  Envoyer
                </button>
              </form>
            </section>
          )}

          {activeTab === "actions" && (
            <section className="action-view">
              <div className="section-title">
                <div>
                  <p className="eyebrow">Actions</p>
                  <h2>Transformer une demande en tache</h2>
                </div>
              </div>

              <form className="mobile-form" onSubmit={createAnnouncement}>
                <h3>Nouvelle annonce</h3>
                <input
                  value={announcementForm.title}
                  onChange={(event) => setAnnouncementForm((prev) => ({ ...prev, title: event.target.value }))}
                  placeholder="Titre"
                  required
                />
                <textarea
                  value={announcementForm.content}
                  onChange={(event) => setAnnouncementForm((prev) => ({ ...prev, content: event.target.value }))}
                  placeholder="Message"
                  required
                />
                <div className="field-row">
                  <select
                    value={announcementForm.channel}
                    onChange={(event) => setAnnouncementForm((prev) => ({ ...prev, channel: event.target.value }))}
                  >
                    <option value="all">Toute l'ecole</option>
                    <option value="teachers">Enseignants</option>
                    <option value="staff">Staff</option>
                  </select>
                  <select
                    value={announcementForm.priority}
                    onChange={(event) => setAnnouncementForm((prev) => ({ ...prev, priority: event.target.value }))}
                  >
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                    <option value="informational">Info</option>
                  </select>
                </div>
                <button type="submit">Creer l'annonce</button>
              </form>

              <form className="mobile-form" onSubmit={createWorkflow}>
                <h3>Workflow interne</h3>
                <select
                  value={workflowForm.type}
                  onChange={(event) => setWorkflowForm((prev) => ({ ...prev, type: event.target.value }))}
                >
                  <option value="leave_request">Demande de conge</option>
                  <option value="report_submission">Depot de rapport</option>
                  <option value="approval_request">Demande d'approbation</option>
                </select>
                <textarea
                  value={workflowForm.payload}
                  onChange={(event) => setWorkflowForm((prev) => ({ ...prev, payload: event.target.value }))}
                  placeholder="Expliquez la demande"
                  required
                />
                <button type="submit">Soumettre</button>
              </form>
            </section>
          )}

          {activeTab === "activity" && (
            <section className="activity-view">
              <div className="section-title">
                <div>
                  <p className="eyebrow">Activite</p>
                  <h2>Ce que l'application gere</h2>
                </div>
                <button type="button" className="ghost-button" onClick={loadData}>
                  Sync
                </button>
              </div>

              <div className="activity-section">
                <h3>Annonces recentes</h3>
                {announcements.slice(0, 4).map((item) => (
                  <article className="activity-row" key={item.id}>
                    <div>
                      <p>{item.title}</p>
                      <span>{item.content}</span>
                    </div>
                    <strong>{item.priority}</strong>
                  </article>
                ))}
                {!announcements.length && <EmptyState>Aucune annonce pour le moment.</EmptyState>}
              </div>

              <div className="activity-section">
                <h3>Workflows</h3>
                {workflows.slice(0, 4).map((item) => (
                  <article className="activity-row" key={item.id}>
                    <div>
                      <p>{formatIntent(item.type)}</p>
                      <span>{item.payload}</span>
                    </div>
                    <strong>{item.status}</strong>
                  </article>
                ))}
                {!workflows.length && <EmptyState>Aucun workflow soumis.</EmptyState>}
              </div>
            </section>
          )}

          {activeTab === "inbox" && (
            <section className="inbox-view">
              <div className="section-title">
                <div>
                  <p className="eyebrow">Notifications</p>
                  <h2>Alertes internes</h2>
                </div>
              </div>

              {notifications.map((item) => {
                const isRead = item.is_read ?? item.read;
                return (
                  <article className={`notification-row ${isRead ? "read" : ""}`} key={item.id}>
                    <div>
                      <p>{item.title}</p>
                      <span>{item.content || "Notification interne EduSync AI"}</span>
                    </div>
                    {!isRead && (
                      <button type="button" className="ghost-button" onClick={() => markNotificationRead(item.id)}>
                        Lu
                      </button>
                    )}
                  </article>
                );
              })}
              {!notifications.length && <EmptyState>Aucune notification.</EmptyState>}
            </section>
          )}

          {activeTab === "guide" && (
            <section className="guide-view">
              <div className="section-title">
                <div>
                  <p className="eyebrow">Comprendre</p>
                  <h2>A quoi sert EduSync AI ?</h2>
                </div>
              </div>

              <div className="guide-list">
                {featureGuide.map((item) => (
                  <article key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                  </article>
                ))}
              </div>

              <div className="analytics-card">
                <h3>Tableau de bord admin</h3>
                {analytics ? (
                  <>
                    <p>Total evenements: {analytics.total_events}</p>
                    <p>Latence moyenne: {analytics.average_response_latency_ms} ms</p>
                    <div className="action-tags">
                      {analytics.department_activity.map((item) => (
                        <span key={item.department}>
                          {item.department}: {item.events}
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p>Les analytics sont visibles avec un compte administrateur.</p>
                )}
              </div>
            </section>
          )}
        </div>

        <nav className="bottom-tabs" aria-label="Navigation principale">
          {[
            ["chat", "Chat"],
            ["actions", "Actions"],
            ["activity", "Suivi"],
            ["inbox", "Inbox"],
            ["guide", "Guide"],
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={activeTab === key ? "active" : ""}
              onClick={() => setActiveTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
      </section>
    </main>
  );
}
