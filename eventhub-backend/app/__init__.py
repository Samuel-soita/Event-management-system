from flask import Flask, request
from flask_cors import CORS   # <-- enhancement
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

    db.init_app(app)
    migrate.init_app(app, db)
    jwt.init_app(app)

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(events_bp, url_prefix="/api/events")
    app.register_blueprint(tickets_bp, url_prefix="/api/tickets")
    app.register_blueprint(payments_bp, url_prefix="/api/payments")
    app.register_blueprint(feedback_bp, url_prefix="/api/feedback")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")

    allowed_origins = [
        "http://localhost:3000",
        "http://localhost:5173",
        "https://event-management-system-yn2p.vercel.app"
    ]

    # ✅ Enhancement: automatically handle OPTIONS + response headers with flask-cors
    CORS(app, resources={
        r"/api/*": {
            "origins": allowed_origins + ["https://*.vercel.app"],
            "supports_credentials": True
        }
    })

    # ✅ Keep your existing preflight handler
    @app.before_request
    def handle_options():
        if request.method == "OPTIONS":
            response = app.make_default_options_response()
            origin = request.headers.get("Origin")
            if origin and (origin in allowed_origins or origin.endswith(".vercel.app")):
                response.headers.add("Access-Control-Allow-Origin", origin)
                response.headers.add("Access-Control-Allow-Credentials", "true")
                response.headers.add(
                    "Access-Control-Allow-Headers",
                    "Content-Type,Authorization,X-Requested-With",
                )
                response.headers.add(
                    "Access-Control-Allow-Methods",
                    "GET,POST,PUT,PATCH,DELETE,OPTIONS",
                )
            return response

    @app.after_request
    def add_cors_headers(response):
        origin = request.headers.get("Origin")
        # Allow localhost or any Vercel preview deployment
        if origin and (origin in allowed_origins or origin.endswith(".vercel.app")):
            response.headers.add("Access-Control-Allow-Origin", origin)
            response.headers.add("Access-Control-Allow-Credentials", "true")
            response.headers.add(
                "Access-Control-Allow-Headers",
                "Content-Type,Authorization,X-Requested-With",
            )
            response.headers.add(
                "Access-Control-Allow-Methods",
                "GET,POST,PUT,PATCH,DELETE,OPTIONS",
            )
        return response

    @app.route("/")
    def index():
        return {"message": "Backend running!"}

    return app
