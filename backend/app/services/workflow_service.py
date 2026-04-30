from sqlalchemy.orm import Session

from app.models.workflow import WorkflowItem, WorkflowStatus, WorkflowType


class WorkflowService:
    def suggest_decision(self, workflow_type: WorkflowType, payload: str) -> str:
        text = payload.lower()
        if workflow_type == WorkflowType.LEAVE_REQUEST:
            if "medical" in text or "urgent" in text:
                return "AI suggestion: prioritize and approve quickly after policy validation."
            return "AI suggestion: verify remaining leave balance before approval."
        if workflow_type == WorkflowType.REPORT_SUBMISSION:
            return "AI suggestion: approve if mandatory sections are complete."
        return "AI suggestion: review attached context and proceed with standard approval matrix."

    def create(self, db: Session, requester_id: int, workflow_type: WorkflowType, payload: str) -> WorkflowItem:
        suggestion = self.suggest_decision(workflow_type, payload)
        item = WorkflowItem(
            requester_id=requester_id,
            type=workflow_type,
            payload=payload,
            ai_suggestion=suggestion,
            status=WorkflowStatus.PENDING,
        )
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    def decide(
        self,
        db: Session,
        item_id: int,
        approver_id: int,
        status: WorkflowStatus,
    ) -> WorkflowItem | None:
        item = db.query(WorkflowItem).filter(WorkflowItem.id == item_id).first()
        if not item:
            return None
        item.approver_id = approver_id
        item.status = status
        db.commit()
        db.refresh(item)
        return item

    def list_items(self, db: Session, requester_id: int | None = None) -> list[WorkflowItem]:
        query = db.query(WorkflowItem)
        if requester_id:
            query = query.filter(WorkflowItem.requester_id == requester_id)
        return query.order_by(WorkflowItem.created_at.desc()).all()


workflow_service = WorkflowService()
