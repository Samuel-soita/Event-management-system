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
    app.config.from_object(Config)

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    # Simple CORS - handles everything centrally
    CORS(app, origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "https://event-management-system-rosy-delta.vercel.app"
    ], supports_credentials=True)

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(tickets_bp, url_prefix="/api/tickets")
    app.register_blueprint(payments_bp, url_prefix="/api/payments")
    app.register_blueprint(feedback_bp, url_prefix="/api/feedback")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    @app.route("/")
    def index():
        return {"message": "✅ Backend running!"}

    @app.route("/api/seed", methods=["POST"])
    def seed_database():
        from seed import seed_data 
        try:
            seed_data()
            return {"message": "Database seeded successfully"}, 200
        except Exception as e:
            import traceback
            traceback.print_exc()
            return {"error": str(e)}, 500

    return app