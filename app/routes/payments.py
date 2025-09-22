from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

# Fixed imports
from app.models import Payment, Ticket, User
from app.extensions import db

payments_bp = Blueprint("payments", __name__, url_prefix="/api/payments")

# ---------------- MAKE PAYMENT ---------------- #
@payments_bp.route("/pay/<int:ticket_id>", methods=["POST"])
@jwt_required()
def make_payment(ticket_id):
    """
    Make a payment for a ticket
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    ticket = Ticket.query.get(ticket_id)
    if not ticket or ticket.user_id != current_user.id:
        return jsonify({"message": "Ticket not found or access denied"}), 404

    # TODO: Integrate with Daraja API here
    # For now, simulate payment success
    payment = Payment(
        ticket_id=ticket.id,
        user_id=current_user.id,
        amount=ticket.price,
        status="completed",
        transaction_code=f"MPESA-{ticket.id}-{current_user.id}"
    )
    ticket.status = "paid"

    db.session.add(payment)
    db.session.commit()

    return jsonify({
        "message": "Payment successful",
        "transaction_code": payment.transaction_code
    }), 200
