import re
from dataclasses import dataclass


@dataclass(frozen=True)
class IntentDefinition:
    keywords: tuple[str, ...]
    phrases: tuple[str, ...]
    response: str
    actions: tuple[str, ...]


class NLPEngine:
    def __init__(self):
        self.intent_definitions: dict[str, IntentDefinition] = {
            "announcement_request": IntentDefinition(
                keywords=(
                    "announce",
                    "announcement",
                    "notice",
                    "broadcast",
                    "message",
                    "inform",
                    "send",
                    "publish",
                    "teachers",
                    "staff",
                    "parents",
                    "urgent",
                ),
                phrases=(
                    "send an announcement",
                    "create an announcement",
                    "inform everyone",
                    "notify teachers",
                    "broadcast message",
                ),
                response=(
                    "I can help draft and route the announcement. Share the audience, priority, "
                    "message content, and timing, then I will prepare it for publication."
                ),
                actions=("draft_announcement", "choose_audience", "set_priority", "schedule_message"),
            ),
            "leave_request": IntentDefinition(
                keywords=(
                    "leave",
                    "absence",
                    "vacation",
                    "permission",
                    "sick",
                    "day off",
                    "recovery",
                    "approval",
                    "request",
                ),
                phrases=(
                    "request leave",
                    "ask for leave",
                    "day off",
                    "sick leave",
                    "absence request",
                ),
                response=(
                    "I can start a leave workflow. Please provide the dates, reason, handover plan, "
                    "and preferred approver so the request can be tracked."
                ),
                actions=("start_leave_workflow", "collect_dates", "notify_approver", "track_decision"),
            ),
            "report_request": IntentDefinition(
                keywords=(
                    "report",
                    "summary",
                    "status",
                    "weekly",
                    "monthly",
                    "metrics",
                    "analytics",
                    "performance",
                    "activity",
                    "dashboard",
                ),
                phrases=(
                    "weekly report",
                    "monthly report",
                    "activity summary",
                    "status update",
                    "performance report",
                ),
                response=(
                    "I can prepare a structured report. Tell me the department, reporting period, "
                    "key highlights, risks, and metrics you want included."
                ),
                actions=("prepare_report_outline", "collect_metrics", "summarize_activity", "export_report"),
            ),
            "meeting_query": IntentDefinition(
                keywords=(
                    "meeting",
                    "slot",
                    "availability",
                    "invite",
                    "agenda",
                    "attendees",
                    "calendar",
                    "reminder",
                    "reschedule",
                ),
                phrases=(
                    "schedule a meeting",
                    "meeting agenda",
                    "find a slot",
                    "send invites",
                    "meeting reminder",
                ),
                response=(
                    "I can organize the meeting workflow. Share attendees, preferred time window, "
                    "agenda, and reminder timing so I can prepare the invite."
                ),
                actions=("create_meeting_plan", "draft_agenda", "send_invites", "schedule_reminder"),
            ),
            "schedule_query": IntentDefinition(
                keywords=(
                    "schedule",
                    "class",
                    "timetable",
                    "period",
                    "room",
                    "teacher",
                    "lesson",
                    "exam",
                    "supervision",
                ),
                phrases=(
                    "class schedule",
                    "exam timetable",
                    "teacher schedule",
                    "room schedule",
                    "supervision schedule",
                ),
                response=(
                    "I can help with schedule information. Provide the class, day, teacher, or exam "
                    "period you need, and I will narrow the request."
                ),
                actions=("identify_schedule_scope", "filter_by_day", "check_teacher_or_class", "prepare_schedule_reply"),
            ),
            "notification_query": IntentDefinition(
                keywords=(
                    "notification",
                    "alert",
                    "inbox",
                    "unread",
                    "reminder",
                    "read",
                    "priority",
                    "important",
                ),
                phrases=(
                    "unread notifications",
                    "mark as read",
                    "important alerts",
                    "notification center",
                ),
                response=(
                    "I can help review notification priority, explain what needs attention, "
                    "and mark items as read once handled."
                ),
                actions=("review_notifications", "prioritize_alerts", "mark_read", "follow_up"),
            ),
            "capability_query": IntentDefinition(
                keywords=(
                    "help",
                    "capabilities",
                    "features",
                    "what can you do",
                    "guide",
                    "explain",
                    "how",
                    "support",
                ),
                phrases=(
                    "what can you do",
                    "show capabilities",
                    "help me",
                    "how does this work",
                ),
                response=(
                    "I can support school communication tasks: announcements, leave workflows, "
                    "meeting coordination, reports, schedules, notifications, and admin analytics."
                ),
                actions=("show_capabilities", "suggest_prompt", "open_guide"),
            ),
        }

    def detect_intent(self, message: str) -> tuple[str, float]:
        text = self._normalize(message)
        if not text:
            return "general_query", 0.3

        best_intent = "general_query"
        best_score = 0.0

        for intent, definition in self.intent_definitions.items():
            keyword_hits = sum(1 for keyword in definition.keywords if self._contains_term(text, keyword))
            phrase_hits = sum(1 for phrase in definition.phrases if phrase in text)
            score = keyword_hits + (phrase_hits * 2.2)

            if score > best_score:
                best_intent = intent
                best_score = score

        if best_score <= 0:
            return "general_query", 0.42

        confidence = min(0.58 + best_score * 0.08, 0.96)
        return best_intent, round(confidence, 2)

    def generate_context_response(self, intent: str, context: dict | None = None) -> tuple[str, list[str]]:
        context = context or {}
        definition = self.intent_definitions.get(intent)

        if definition:
            response = definition.response
            actions = list(definition.actions)
        else:
            response = (
                "I can help turn school operations messages into clear next steps. "
                "Try asking for an announcement, leave workflow, meeting, report, schedule, or notification review."
            )
            actions = ["clarify_request", "show_capabilities", "suggest_prompt"]

        department = context.get("department")
        if department:
            response += f" I will keep the {department} department context attached to this request."

        return response, actions

    def _normalize(self, message: str) -> str:
        return re.sub(r"\s+", " ", message.lower().strip())

    def _contains_term(self, text: str, term: str) -> bool:
        if " " in term:
            return term in text
        return re.search(rf"\b{re.escape(term)}\b", text) is not None
