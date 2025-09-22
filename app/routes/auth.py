from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from datetime import timedelta

# Fixed imports
from app.models import User
from app.extensions import db

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

# ---------------- REGISTER ---------------- #
@auth_bp.route("/register", methods=["POST"])
def register():
    """
    Register a new user.
    Role defaults to 'user'. Password is hashed.
    """
    data = request.json
    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"message": "Email already exists"}), 400

    user = User(
        username=data["username"],
        email=data["email"],
        role=data.get("role", "user")
    )
    user.set_password(data["password"])
    db.session.add(user)
    db.session.commit()
    return jsonify({"message": "User registered successfully"}), 201

# ---------------- LOGIN ---------------- #
@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Login user and return JWT access token
    """
    data = request.json
    user = User.query.filter_by(email=data["email"]).first()
    if user and user.check_password(data["password"]):
        token = create_access_token(
            identity=user.id,
            expires_delta=timedelta(hours=24)
        )
        return jsonify({"token": token, "role": user.role}), 200

    return jsonify({"message": "Invalid credentials"}), 401

# ---------------- PROTECTED ROUTE EXAMPLE ---------------- #
@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_current_user():
    """
    Example of a protected route that returns the current user's info
    """
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404
    return jsonify({"id": user.id, "username": user.username, "email": user.email, "role": user.role})
