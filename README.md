# Event-management-system
An Event Management System built with React and Flask that enables users to discover, join, and manage events, while organizers create events and admins oversee users, tickets, and analytics

📌 Features

🔑 Authentication
 
-Sign Up – Create a new account.

-Log In / Log Out – Secure access to the platform.

-Update Profile – Manage personal details easily.


📅Browse Events

-View upcoming events in an organized list.

-Search events by name, date, or category.

-Filter events (e.g., concerts, conferences, workshops).

📝 Event Details

-Event title, description, location, date, and time.

-Ticket price and availability.

-Organizer information included for clarity.


🎟️ RSVP / Registration

Register/RSVP for an event with one click.

Cancel RSVP if plans change.


🏗️ Tech Stack

Frontend: HTML, CSS, JavaScript

Backend: Flask (Python)

Database: SQLite (or PostgreSQL/MySQL if scaling)

ORM: SQLAlchemy


Authentication: Flask-Login / JWT (depending on implementation)


⚙️ Installation & Setup
1. Clone the Repository
git clone https://github.com/your-username/event-management-system.git
cd event-management-system

2. Create & Activate Virtual Environment
python -m venv venv
source venv/bin/activate   # On macOS/Linux
venv\Scripts\activate      # On Windows

3. Install Dependencies
pip install -r requirements.txt

4. Set Up the Database

Run migrations and seed the database with sample events:

flask db upgrade
python server/seed.py

5. Run the Server
flask run


The app will be live at:
👉 http://127.0.0.1:5000



🛠️ Future Enhancements

✅ Ticket booking and online payments

✅ Event reminders/notification via email or SMS

✅ Admin dashboard for event organisers

👩‍💻 Author

Developed with ❤️ by Samuel Soita, Hafifa Hussein

📧 Email: hafifahussein5@gmail.com

🌐 GitHub:https://github.com/Samuel-soita
