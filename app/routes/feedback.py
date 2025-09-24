from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

# Fixed imports
from app.models import Feedback, Event, User
from app.extensions import db

feedback_bp = Blueprint("feedback", __name__, url_prefix="/api/feedback")

# ---------------- SUBMIT FEEDBACK ---------------- #
@feedback_bp.route("/submit", methods=["POST"])
@jwt_required()
def submit_feedback():
    """
    Submit feedback for an event
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    data = request.json
    event = Event.query.get(data.get("event_id"))
    if data.get("event_id") and not event:
        return jsonify({"message": "Event not found"}), 404

    feedback = Feedback(
        user_id=current_user.id,
        event_id=event.id if event else None,
        message=data["message"]
    )
    db.session.add(feedback)
    db.session.commit()
    return jsonify({"message": "Feedback submitted"}), 201

# ---------------- LIST FEEDBACK (ADMIN ONLY) ---------------- #
@feedback_bp.route("/", methods=["GET"])
@jwt_required()
def list_feedback():
    """
    List all feedback (admin only)
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user or current_user.role != "admin":
        return jsonify({"message": "Admin access required"}), 403

    feedbacks = Feedback.query.all()
    result = []
    for fb in feedbacks:
        result.append({
            "id": fb.id,
            "user_id": fb.user_id,
            "event_id": fb.event_id,
            "message": fb.message,
            "created_at": fb.created_at.isoformat() if fb.created_at else None
        })
    return jsonify(result), 200

@feedback_bp.route("/my", methods=["GET"])
@jwt_required()
def get_my_feedback():
    """
    Get current user's feedback
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    feedbacks = Feedback.query.filter_by(user_id=current_user.id).all()
    result = []
    for fb in feedbacks:
        result.append({
            "id": fb.id,
            "user_id": fb.user_id,
            "event_id": fb.event_id,
            "message": fb.message,
            "created_at": fb.created_at.isoformat() if fb.created_at else None
        })
    return jsonify(result), 200