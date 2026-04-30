from collections.abc import Iterable


class NLPEngine:
    def __init__(self):
        self.intent_keywords: dict[str, Iterable[str]] = {
            "schedule_query": ["schedule", "class", "timetable"],
            "meeting_query": ["meeting", "slot", "availability"],
            "announcement_request": ["announce", "announcement", "notice"],
            "leave_request": ["leave", "vacation", "absence"],
            "report_request": ["report", "summary", "status"],
        }

    def detect_intent(self, message: str) -> tuple[str, float]:
        text = message.lower()
        best_intent = "general_query"
        best_score = 0.4

        for intent, keywords in self.intent_keywords.items():
            score = sum(1 for token in keywords if token in text)
            if score > best_score:
                best_intent = intent
                best_score = min(0.55 + score * 0.1, 0.95)

        return best_intent, best_score

    def generate_context_response(self, intent: str, context: dict | None = None) -> tuple[str, list[str]]:
        context = context or {}

        templates = {
            "schedule_query": (
                "I can help with schedules. Please provide class level and day, then I can retrieve timing details.",
                ["open_schedule", "filter_by_day"],
            ),
            "meeting_query": (
                "For meeting support, share preferred attendees and time range. I can draft an invite and reminder.",
                ["create_meeting", "send_invites"],
            ),
            "announcement_request": (
                "I can generate and schedule an announcement. Specify audience, priority, and release time.",
                ["draft_announcement", "schedule_message"],
            ),
            "leave_request": (
                "Leave workflow can be initiated now. Provide dates and reason to create an approval request.",
                ["init_leave_workflow", "notify_approver"],
            ),
            "report_request": (
                "I can assist with report automation. Tell me the department and reporting period.",
                ["start_report_workflow", "generate_summary"],
            ),
        }

        response, actions = templates.get(
            intent,
            (
                "I can support announcements, meetings, schedules, and approvals. What task do you want to automate?",
                ["show_capabilities"],
            ),
        )

        if context.get("department"):
            response += f" Context captured for {context['department']} department."

        return response, actions
