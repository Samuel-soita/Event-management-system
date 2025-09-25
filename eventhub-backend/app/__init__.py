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
    app = Flask(__name__)
    app.config["JWT_SECRET_KEY"] = "super-secret"
    app.config.from_object(Config)

    # ----------------- Allowed Origins ----------------- #
    allowed_origins = [
        "http://localhost:3000",
        "https://event-management-system-yn2p.vercel.app",
        # add more deployed URLs if needed
    ]

    # ----------------- Dynamic CORS ----------------- #
    def get_origin():
        origin = request.headers.get("Origin")
        if origin in allowed_origins:
            return origin
        return None

    CORS(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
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

    @app.route("/")
    def index():
        return {"message": "Event Management Backend is running!"}

    return app
