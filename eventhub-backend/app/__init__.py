from flask import Flask
from flask_cors import CORS
from .extensions import db, migrate, jwt
from .routes.auth import auth_bp
from .routes.events import events_bp
from .routes.tickets import tickets_bp
from .routes.payments import payments_bp
from .routes.feedback import feedback_bp
from .routes.notifications import notifications_bp
from config import Config


def create_app():
    """
    Factory function to create and configure the Flask app.
    Handles initialization of extensions, blueprints, and CORS.
    """
    app = Flask(__name__)

    # ✅ Load configuration FROM Config class only
    app.config.from_object(Config)

    # 🔌 Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # 🌍 CORS Configuration - Allow all Vercel domains
    allowed_origins = [
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    # Custom origin checker for Vercel wildcard
    def check_origin(origin):
        """Allow localhost and all vercel.app domains"""
        if not origin:
            return False
        
        # Allow localhost origins
        if origin in allowed_origins:
            return True
        
        # Allow any *.vercel.app domain (all your Vercel deployments)
        if origin.startswith('https://') and origin.endswith('.vercel.app'):
            return True
        
        return False

    CORS(
        app,
        origins=check_origin,
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization"],
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"]
    )

    # 📦 Register blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(tickets_bp, url_prefix="/api/tickets")
    app.register_blueprint(payments_bp, url_prefix="/api/payments")
    app.register_blueprint(feedback_bp, url_prefix="/api/feedback")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    # 🏠 Root health-check route
    @app.route("/")
    def index():
        return {"message": "✅ Backend running!"}

    return app