from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import Payment, Ticket, User
from app.extensions import db
import requests
from datetime import datetime

payments_bp = Blueprint("payments", __name__, url_prefix="/api/payments")


# ---------------- MAKE PAYMENT ---------------- #
@payments_bp.route("/pay/<int:ticket_id>", methods=["POST"])
@jwt_required()
def make_payment(ticket_id):
    """
    Make a payment for a ticket via IntaSend M-Pesa STK Push.
    Enhanced with better error handling and logging.
    """
    try:
        # ----------------- Get User & Ticket ----------------- #
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        if not user:
            return jsonify({"message": "User not found"}), 404
        if not user.phone_number:
            return jsonify({"message": "User phone number missing"}), 400

        ticket = Ticket.query.get(ticket_id)
        if not ticket or ticket.user_id != user.id:
            return jsonify({"message": "Ticket not found or access denied"}), 404
        if ticket.status == "paid":
            return jsonify({"message": "Ticket already paid"}), 400

        # ----------------- IntaSend Config ----------------- #
        INTASEND_ENV = current_app.config.get("INTASEND_ENV", "sandbox")
        INTASEND_API_URL = "https://sandbox.intasend.com/api/v1/collection/initiate" if INTASEND_ENV == "sandbox" else "https://api.intasend.com/api/v1/collection/initiate"
        INTASEND_SECRET_KEY = current_app.config.get("INTASEND_SECRET_KEY")
        CALLBACK_URL = current_app.config.get("INTASEND_CALLBACK_URL")

        if not INTASEND_SECRET_KEY or not CALLBACK_URL:
            current_app.logger.error("Payment configuration missing")
            return jsonify({"message": "Payment configuration missing"}), 500

        headers = {
            "Authorization": f"Bearer {INTASEND_SECRET_KEY}",
            "Content-Type": "application/json"
        }

        payload = {
            "type": "mpesa",
            "amount": ticket.price,
            "currency": "KES",
            "phone_number": user.phone_number,
            "email": user.email or "",
            "narration": f"Payment for Ticket {ticket.id}",
            "callback_url": CALLBACK_URL
        }

        current_app.logger.info(f"[Payment] Payload: {payload}")

        # ----------------- Send Request ----------------- #
        try:
            response = requests.post(
                f"{INTASEND_API_URL}/payments",
                json=payload,
                headers=headers,
                timeout=15
            )
        except requests.exceptions.RequestException as e:
            current_app.logger.error(f"[Payment] IntaSend request failed: {e}")
            return jsonify({"message": "Payment service unavailable", "error": str(e)}), 503

        # ----------------- Parse Response ----------------- #
        if not response.ok:
            current_app.logger.error(f"[Payment] Bad response ({response.status_code}): {response.text}")
            return jsonify({
                "message": "Payment provider error",
                "status_code": response.status_code,
                "response": response.text
            }), 502

        try:
            res_data = response.json()
        except ValueError:
            current_app.logger.error(f"[Payment] Non-JSON response: {response.text}")
            return jsonify({"message": "Invalid response from payment provider"}), 502

        txn_code = res_data.get("transaction_code") or res_data.get("reference")
        if not txn_code:
            current_app.logger.error(f"[Payment] Missing transaction code: {res_data}")
            return jsonify({"message": "Payment response missing transaction code"}), 500

        if Payment.query.filter_by(transaction_code=txn_code).first():
            return jsonify({"message": "Duplicate transaction detected"}), 400

        # ----------------- Create Payment ----------------- #
        payment = Payment(
            ticket_id=ticket.id,
            user_id=user.id,
            event_id=ticket.event_id,
            amount=ticket.price,
            status="pending",
            transaction_code=txn_code,
            created_at=datetime.utcnow()
        )
        ticket.status = "pending"
        db.session.add(payment)
        db.session.commit()

        current_app.logger.info(f"[Payment] Initiated for ticket {ticket.id}, txn_code={txn_code}")

        return jsonify({
            "success": True,
            "message": "Payment initiated. Complete on your phone.",
            "transaction_code": txn_code,
            "payment_status": payment.status,
            "intasend_response": res_data
        }), 200

    except Exception as e:
        current_app.logger.error(f"[Payment] Unexpected error: {e}", exc_info=True)
        return jsonify({"message": "An internal error occurred", "error": str(e)}), 500


# ---------------- CALLBACK ---------------- #
@payments_bp.route("/callback", methods=["POST"])
def payment_callback():
    """
    Handle IntaSend M-Pesa callback to update payment and ticket status.
    Enhanced with better logging and safe checks.
    """
    try:
        data = request.get_json(silent=True) or {}
        txn_code = data.get("transaction_code")
        status = data.get("status")

        if not txn_code or not status:
            current_app.logger.warning(f"[Callback] Invalid data: {data}")
            return jsonify({"message": "Invalid callback data"}), 400

        current_app.logger.info(f"[Callback] Received: {data}")

        payment = Payment.query.filter_by(transaction_code=txn_code).first()
        if not payment:
            current_app.logger.warning(f"[Callback] Payment not found for txn_code={txn_code}")
            return jsonify({"message": "Payment not found"}), 404

        if payment.status in ["completed", "failed"]:
            current_app.logger.info(f"[Callback] Duplicate callback for txn_code={txn_code}")
            return jsonify({"message": "Callback already processed"}), 200

        ticket = Ticket.query.get(payment.ticket_id)
        if status.lower() == "success":
            payment.status = "completed"
            if ticket:
                ticket.status = "paid"
        else:
            payment.status = "failed"
            if ticket:
                ticket.status = "unpaid"

        payment.updated_at = datetime.utcnow()
        db.session.commit()

        current_app.logger.info(f"[Callback] Payment updated: txn_code={txn_code}, status={payment.status}")

        return jsonify({"message": "Callback processed successfully"}), 200

    except Exception as e:
        current_app.logger.error(f"[Callback] Error: {e}", exc_info=True)
        return jsonify({"message": "Error processing callback", "error": str(e)}), 500
