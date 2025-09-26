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

    # 🔑 Security key for JWT tokens (move to ENV in production!)
    app.config["JWT_SECRET_KEY"] = "super-secret"
    app.config.from_object(Config)

    # 🔌 Initialize extensions
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # 📦 Register blueprints
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(tickets_bp, url_prefix="/api/tickets")
    app.register_blueprint(payments_bp, url_prefix="/api/payments")
    app.register_blueprint(feedback_bp, url_prefix="/api/feedback")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    # 🌍 Explicitly allowed origins
    allowed_origins = [
        "http://localhost:3000",   # React local dev
        "http://127.0.0.1:3000",   # Alternate localhost
        "https://event-management-system-id11.onrender.com",  # Your Render backend (optional)
        "https://event-management-system-yn2p-2pphuji7w.vercel.app",  # Vercel preview
        "https://event-management-system-yn2p-9q8y0js2z.vercel.app",  # Another preview
    ]

    # ✅ Configure Flask-CORS
    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True
    )

    # 🏠 Root health-check route
    @app.route("/")
    def index():
        return {"message": "✅ Backend running!"}

    return app
