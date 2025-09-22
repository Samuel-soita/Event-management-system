from flask import Flask
from flask_cors import CORS  # <- Import CORS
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
    app.config.from_object(Config)

    # ----------------- Enable CORS ----------------- #
    CORS(app, resources={
        r"/api/*": {
            "origins": ["http://localhost:3000", "http://127.0.0.1:3000"],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization", "X-Requested-With"]
        }
    })  # Allow all origins (good for development)

    # ----------------- Initialize Extensions ----------------- #
    db.init_app(app)          # SQLAlchemy
    migrate.init_app(app, db) # Flask-Migrate
    jwt.init_app(app)         # JWT Manager

    # ----------------- Register Blueprints ----------------- #
    app.register_blueprint(auth_bp)     # Authentication
    app.register_blueprint(events_bp)   # Events
    app.register_blueprint(tickets_bp)  # Tickets
    app.register_blueprint(payments_bp) # Payments (Daraja)
    app.register_blueprint(feedback_bp) # Feedback

    # ----------------- Root Route for Testing ----------------- #
    @app.route("/")
    def index():
        return {"message": "Event Management Backend is running!"}

    return app
