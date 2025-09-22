# config.py
import os

basedir = os.path.abspath(os.path.dirname(__file__))

class Config:
    # General
    SECRET_KEY = os.environ.get("SECRET_KEY") or "super-secret-key"

    # Database
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL") or f"sqlite:///{os.path.join(basedir, 'db.sqlite3')}"
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # JWT
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY") or "super-jwt-secret-key"

    # Daraja API credentials (sandbox)
    DARJA_CONSUMER_KEY = os.environ.get("DARJA_CONSUMER_KEY") or "YOUR_CONSUMER_KEY"
    DARJA_CONSUMER_SECRET = os.environ.get("DARJA_CONSUMER_SECRET") or "YOUR_CONSUMER_SECRET"
    DARJA_SHORTCODE = os.environ.get("DARJA_SHORTCODE") or "YOUR_SHORTCODE"
    DARJA_PASSKEY = os.environ.get("DARJA_PASSKEY") or "YOUR_PASSKEY"
    DARJA_ENV = os.environ.get("DARJA_ENV") or "sandbox"  # or 'production'
