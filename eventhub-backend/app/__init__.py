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
import re


def create_app():
    app = Flask(__name__)
    app.config["JWT_SECRET_KEY"] = "super-secret"
    app.config.from_object(Config)

    # ----------------- Dynamic CORS ----------------- #
    def cors_origin_validator(origin):
        if origin is None:
            return False
        # Allow localhost for dev
        if origin.startswith("http://localhost:"):
            return True
        # Allow any Vercel frontend domain (preview or production)
        if re.match(r"^https:\/\/.*\.vercel\.app$", origin):
            return True
        return False

    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origin_validator}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    )

    # ----------------- Initialize Extensions ----------------- #
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # ----------------- Register Blueprints ----------------- #
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(tickets_bp, url_prefix="/api/tickets")
    app.register_blueprint(payments_bp, url_prefix="/api/payments")
    app.register_blueprint(feedback_bp, url_prefix="/api/feedback")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    # ----------------- Root Route ----------------- #
    @app.route("/")
    def index():
        return {"message": "Event Management Backend is running!"}

    return app
