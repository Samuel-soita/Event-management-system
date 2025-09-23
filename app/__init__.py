from flask import Flask
from flask_cors import CORS
from .extensions import db, migrate, jwt
from .routes.auth import auth_bp
from .routes.events import events_bp
from .routes.tickets import tickets_bp
from .routes.payments import payments_bp
from .routes.feedback import feedback_bp
from config import Config

def create_app():
    """
    Flask application factory.
    Initializes the app, configures extensions, and registers blueprints.
    """
    app = Flask(__name__)
    app.config["JWT_SECRET_KEY"] = "super-secret" 
    app.config.from_object(Config)

    # ----------------- Enable CORS ----------------- #
    # ✅ Updated: allow all methods explicitly and restricted origins to your frontend
    CORS(
        app,
        resources={r"/api/*": {"origins": ["http://localhost:3000", "http://127.0.0.1:3000"]}},
        supports_credentials=True,
        allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]  # Added PATCH
    )

    # ----------------- Initialize Extensions ----------------- #
    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # ----------------- Register Blueprints ----------------- #
    # ✅ Added URL prefixes to all blueprints to prevent 404 errors
    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(tickets_bp, url_prefix="/api/tickets")
    app.register_blueprint(payments_bp, url_prefix="/api/payments")
    app.register_blueprint(feedback_bp, url_prefix="/api/feedback")

    # ----------------- Root Route for Testing ----------------- #
    @app.route("/")
    def index():
        return {"message": "Event Management Backend is running!"}

    return app
