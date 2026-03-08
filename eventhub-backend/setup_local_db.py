from app import create_app
from app.extensions import db
from app.models import User, Event, Ticket, Payment, Feedback, Notification
import os

app = create_app()

with app.app_context():
    db_path = os.path.join(app.root_path, '..', 'events.db')
    if os.path.exists(db_path):
        os.remove(db_path)
    
    print("Creating all tables...")
    db.create_all()
    print("Tables created successfully!")

    # run seed.py logic here or just call it
    import seed
    print("Seeding database...")
    # seed.py seems to have a main block, I'll just run it as a subprocess or import and call if it has a function
