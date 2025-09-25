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
    app = Flask(__name__)
    app.config["JWT_SECRET_KEY"] = "super-secret"
    app.config.from_object(Config)

    # ----------------- Enable CORS ----------------- #
    cors_origins = [
        "http://localhost:3000",  # Dev
        "https://event-management-system-five-topaz.vercel.app",  # Frontend Vercel preview
        "https://event-management-system-ndy4jw0hv-samuels-projects-2d3d52d2.vercel.app"  # Frontend Vercel production
    ]

    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]
    )

    # ----------------- Optional: Ensure headers for all responses ----------------- #
    @app.after_request
    def add_cors_headers(response):
        response.headers.add("Access-Control-Allow-Origin", ", ".join(cors_origins))
        response.headers.add("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Requested-With")
        response.headers.add("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS")
        return response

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
