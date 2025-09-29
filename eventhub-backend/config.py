# config.py
import os

basedir = os.path.abspath(os.path.dirname(__file__))

class Config:
    # ---------------- General ----------------
    SECRET_KEY = os.environ.get("SECRET_KEY") or "super-secret-key"

    # ---------------- Database ----------------
    database_url = os.environ.get("DATABASE_URL")
    
    if database_url:
        # Replace postgres:// with postgresql:// if needed
        if database_url.startswith("postgres://"):
            database_url = database_url.replace("postgres://", "postgresql://", 1)
        
        # Use psycopg (version 3) driver
        if "postgresql://" in database_url and "?" not in database_url:
            database_url = database_url + "?driver=psycopg"
        elif "postgresql://" in database_url:
            database_url = database_url + "&driver=psycopg"
    
    SQLALCHEMY_DATABASE_URI = database_url or "sqlite:///default.db"
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # ---------------- JWT ----------------
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY") or "super-jwt-secret-key"

    # ---------------- CORS ----------------
    CORS_ORIGINS = os.environ.get("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173").split(",")

    # ---------------- IntaSend ----------------
    INTASEND_ENV = os.environ.get("INTASEND_ENV") or "test"
    INTASEND_SECRET_KEY = os.environ.get("INTASEND_SECRET_KEY") or "ISSecretKey_test_ac0a75b7-022e-4493-8c7c-d7d0311f4ccd"
    INTASEND_PUBLISHABLE_KEY = os.environ.get("INTASEND_PUBLISHABLE_KEY") or "ISPubKey_test_ca9a534c-98e0-4242-8e6d-079264be54cf"
    INTASEND_CALLBACK_URL = os.environ.get("INTASEND_CALLBACK_URL") or "https://sommer-homocentric-ha.ngrok-free.dev/api/payments/callback"