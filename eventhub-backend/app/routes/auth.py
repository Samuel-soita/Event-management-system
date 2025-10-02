from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from datetime import timedelta
from app.models import User
from app.extensions import db

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

# ---------------- REGISTER ---------------- #
@auth_bp.route("/register", methods=["POST"])
def register():
    try:
        data = request.get_json()
        if not data or not all(k in data for k in ["username", "email", "password"]):
            return jsonify({"success": False, "error": "Missing required fields"}), 400

        # Check if email already exists
        if User.query.filter_by(email=data["email"]).first():
            return jsonify({"success": False, "error": "Email already exists"}), 400

        # ✅ FIX: Also check if username already exists
        if User.query.filter_by(username=data["username"]).first():
            return jsonify({"success": False, "error": "Username already exists"}), 400

        user = User(
            username=data["username"].strip(),
            email=data["email"].strip(),
            role=data.get("role", "user")
        )
        user.set_password(data["password"])
        db.session.add(user)
        db.session.commit()

        token = create_access_token(
            identity=str(user.id),
            expires_delta=timedelta(days=7),
            additional_claims={"role": user.role}
        )

        return jsonify({
            "success": True,
            "message": "User registered successfully",
            "token": token,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role
            }
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": f"Server error: {str(e)}"}), 500


# ---------------- DELETE ACCOUNT ---------------- #
@auth_bp.route("/delete", methods=["DELETE"])
@jwt_required()
def delete_account():
    try:
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        if not user:
            return jsonify({"success": False, "error": "User not found"}), 404

        db.session.delete(user)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Account deleted successfully"
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": f"Server error: {str(e)}"}), 500


# ---------------- LOGIN ---------------- #
@auth_bp.route("/login", methods=["POST"])
def login():
    try:
        data = request.get_json()
        if not data or "email" not in data or "password" not in data:
            return jsonify({"success": False, "error": "Email and password are required"}), 400

        user = User.query.filter_by(email=data["email"].strip()).first()
        if user and user.check_password(data["password"]):
            token = create_access_token(
                identity=str(user.id),
                expires_delta=timedelta(hours=24),
                additional_claims={"role": user.role}
            )
            return jsonify({
                "success": True,
                "message": "Login successful",
                "token": token,
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role
                }
            }), 200

        return jsonify({"success": False, "error": "Invalid credentials"}), 401

    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": f"Server error: {str(e)}"}), 500


# ---------------- GET CURRENT USER ---------------- #
@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def get_current_user():
    try:
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        if not user:
            return jsonify({"success": False, "error": "User not found"}), 404

        return jsonify({
            "success": True,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role,
                "created_at": user.created_at.isoformat() if user.created_at else None
            }
        }), 200

    except Exception as e:
        return jsonify({"success": False, "error": f"Server error: {str(e)}"}), 500


# ---------------- GET / UPDATE PROFILE ---------------- #
@auth_bp.route("/profile", methods=["GET", "PUT"])
@jwt_required()
def user_profile():
    try:
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        if not user:
            return jsonify({"success": False, "error": "User not found"}), 404

        if request.method == "GET":
            return jsonify({
                "success": True,
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role,
                    "created_at": user.created_at.isoformat() if user.created_at else None
                }
            }), 200

        elif request.method == "PUT":
            data = request.get_json()
            if not data:
                return jsonify({"success": False, "error": "No data provided"}), 400

            # Username validation
            if 'username' in data:
                username = data['username'].strip()
                if not username:
                    return jsonify({"success": False, "error": "Username is required"}), 400
                if username != user.username and User.query.filter_by(username=username).first():
                    return jsonify({"success": False, "error": "Username already exists"}), 400
                user.username = username

            # Email validation
            if 'email' in data:
                email = data['email'].strip()
                if not email:
                    return jsonify({"success": False, "error": "Email is required"}), 400
                if email != user.email and User.query.filter_by(email=email).first():
                    return jsonify({"success": False, "error": "Email already exists"}), 400
                user.email = email

            db.session.commit()

            return jsonify({
                "success": True,
                "message": "Profile updated successfully",
                "user": {
                    "id": user.id,
                    "username": user.username,
                    "email": user.email,
                    "role": user.role,
                    "created_at": user.created_at.isoformat() if user.created_at else None
                }
            }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": f"Server error: {str(e)}"}), 500
