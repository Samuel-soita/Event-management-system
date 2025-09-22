from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import Payment, Ticket, User
from app.extensions import db
import requests
import base64
from datetime import datetime

payments_bp = Blueprint("payments", __name__, url_prefix="/api/payments")

# ---------------- MAKE PAYMENT ---------------- #
@payments_bp.route("/pay/<int:ticket_id>", methods=["POST"])
@jwt_required()
def make_payment(ticket_id):
    """
    Make a payment for a ticket via Daraja STK Push
    """
    user_id = get_jwt_identity()
    current_user = User.query.get(user_id)
    if not current_user:
        return jsonify({"message": "User not found"}), 404

    ticket = Ticket.query.get(ticket_id)
    if not ticket or ticket.user_id != current_user.id:
        return jsonify({"message": "Ticket not found or access denied"}), 404

    # ---------------- Daraja API Integration ---------------- #
    consumer_key = current_app.config["DARJA_CONSUMER_KEY"]
    consumer_secret = current_app.config["DARJA_CONSUMER_SECRET"]
    shortcode = current_app.config["DARJA_SHORTCODE"]
    passkey = current_app.config["DARJA_PASSKEY"]
    env = current_app.config["DARJA_ENV"]

    base_url = "https://sandbox.safaricom.co.ke" if env == "sandbox" else "https://api.safaricom.co.ke"

    # 1️⃣ Get access token
    auth = base64.b64encode(f"{consumer_key}:{consumer_secret}".encode()).decode()
    token_res = requests.get(f"{base_url}/oauth/v1/generate?grant_type=client_credentials",
                            headers={"Authorization": f"Basic {auth}"})
    access_token = token_res.json().get("access_token")

    # 2️⃣ Prepare STK Push request
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    password_str = f"{shortcode}{passkey}{timestamp}"
    password = base64.b64encode(password_str.encode()).decode()

    stk_payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": ticket.price,
        "PartyA": current_user.phone_number,
        "PartyB": shortcode,
        "PhoneNumber": current_user.phone_number,
        "CallBackURL": "https://yourdomain.com/api/payments/callback",
        "AccountReference": f"Ticket-{ticket.id}",
        "TransactionDesc": f"Payment for Ticket {ticket.id}"
    }

    # Make the STK Push request
    stk_response = requests.post(f"{base_url}/mpesa/stkpush/v1/processrequest",
                                json=stk_payload,
                                headers={"Authorization": f"Bearer {access_token}"})

    # Save payment as pending until callback confirms
    payment = Payment(
        ticket_id=ticket.id,
        user_id=current_user.id,
        amount=ticket.price,
        status="pending",
        transaction_code=f"MPESA-{ticket.id}-{current_user.id}"
    )
    ticket.status = "pending"

    db.session.add(payment)
    db.session.commit()

    return jsonify({
        "message": "Payment initiated. Complete on your phone.",
        "transaction_code": payment.transaction_code,
        "stk_response": stk_response.json()
    }), 200


# ---------------- CALLBACK ---------------- #
@payments_bp.route("/callback", methods=["POST"])
def payment_callback():
    """
    Handle Daraja STK Push callback to update payment and ticket status
    """
    data = request.json
    mpesa_result = data.get("Body", {}).get("stkCallback", {})
    checkout_request_id = mpesa_result.get("CheckoutRequestID")
    result_code = mpesa_result.get("ResultCode")

    # Find the payment in DB (using transaction_code pattern)
    payment = Payment.query.filter(Payment.transaction_code.like(f"%{checkout_request_id}%")).first()
    if payment:
        ticket = Ticket.query.get(payment.ticket_id)
        if result_code == 0:
            payment.status = "completed"
            if ticket:
                ticket.status = "paid"
        else:
            payment.status = "failed"
            if ticket:
                ticket.status = "unpaid"
        db.session.commit()

    return jsonify({"message": "Callback received"}), 200
