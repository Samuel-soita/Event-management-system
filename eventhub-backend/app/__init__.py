from flask import Flask, request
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

    # 🔌 Initialize extensions (DB, Migrations, JWT)
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # 📦 Register blueprints (API endpoints grouped by feature)
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(tickets_bp, url_prefix="/api/tickets")
    app.register_blueprint(payments_bp, url_prefix="/api/payments")
    app.register_blueprint(feedback_bp, url_prefix="/api/feedback")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    # 🌍 Allowed origins:
    # - Local dev servers
    # - Any Vercel preview or production domain (*.vercel.app)
    # - Add production custom domain here if you use one
    allowed_origins = [
        r"http://localhost:\d+",     # Matches localhost:3000, 5173, etc.
        r"https://.*\.vercel\.app"   # Matches ANY Vercel deployment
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
