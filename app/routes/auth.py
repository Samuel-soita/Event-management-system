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
    Register a new user and return JWT token for auto-login.
    """
    data = request.json
    
    # Validation
    if not data or not all(k in data for k in ["username", "email", "password"]):
        return jsonify({"message": "Missing required fields"}), 400
    
    if User.query.filter_by(email=data["email"]).first():
        return jsonify({"message": "Email already exists"}), 400

    # Create user
    user = User(
        username=data["username"],
        email=data["email"],
        role=data.get("role", "user")
    )
    user.set_password(data["password"])
    db.session.add(user)
    db.session.commit()
    
    # ✅ FIX: cast user.id to string for JWT
    access_token = create_access_token(
        identity=str(user.id),  # <-- FIXED
        expires_delta=timedelta(days=7),
        additional_claims={"role": user.role}
    )
    
    return jsonify({
        "message": "User registered successfully",
        "token": access_token,
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role
        }
    }), 201

# ---------------- LOGIN ---------------- #
@auth_bp.route("/login", methods=["POST"])
def login():
    """
    Login user and return JWT access token
    """
    data = request.json
    user = User.query.filter_by(email=data["email"]).first()
    if user and user.check_password(data["password"]):
        # ✅ FIX: cast user.id to string
        token = create_access_token(
            identity=str(user.id),  # <-- FIXED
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
    # ✅ FIX: convert back to int before querying
    user_id = int(get_jwt_identity())  # <-- FIXED
    user = User.query.get(user_id)
    if not user:
        return jsonify({"message": "User not found"}), 404
    return jsonify({
        "id": user.id,
        "username": user.username,
        "email": user.email,
        "role": user.role
    })
# ---------------- UPDATE PROFILE   ---------------- #

@auth_bp.route("/profile", methods=["GET", "PUT"])
@jwt_required()
def user_profile():
    """
    Get or update user profile information
    """
    try:
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({"message": "User not found"}), 404
        
        if request.method == "GET":
            return jsonify({
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role,
                "created_at": user.created_at.isoformat() if user.created_at else None
            }), 200
        
        elif request.method == "PUT":
            data = request.json
            
            if not data:
                return jsonify({"message": "No data provided"}), 400
            
            # Validate required fields
            if 'username' in data and not data['username'].strip():
                return jsonify({"message": "Username is required"}), 400
            
            if 'email' in data and not data['email'].strip():
                return jsonify({"message": "Email is required"}), 400
            
            # Check username uniqueness (if changed)
            if 'username' in data and data['username'] != user.username:
                existing_user = User.query.filter_by(username=data['username']).first()
                if existing_user and existing_user.id != user.id:
                    return jsonify({"message": "Username already exists"}), 400
                user.username = data['username']
            
            # Check email uniqueness (if changed)
            if 'email' in data and data['email'] != user.email:
                existing_user = User.query.filter_by(email=data['email']).first()
                if existing_user and existing_user.id != user.id:
                    return jsonify({"message": "Email already exists"}), 400
                user.email = data['email']
            
            db.session.commit()
            
            return jsonify({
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
        return jsonify({"message": "Error processing request", "error": str(e)}), 500