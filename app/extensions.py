from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate
from flask_jwt_extended import JWTManager

# Initialize DB
db = SQLAlchemy()

# Initialize Flask-Migrate
migrate = Migrate()

# Initialize JWT
jwt = JWTManager()
