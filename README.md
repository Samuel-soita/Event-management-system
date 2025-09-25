# Event Management System

An Event Management System built with React and Flask that enables users to discover, join, and manage events, while organizers create events and admins oversee users, tickets, and analytics. Includes integrated M-Pesa payment processing for seamless ticket purchases.

![Event Management System](https://img.shields.io/badge/React-18.2.0-blue) ![Flask](https://img.shields.io/badge/Flask-2.3.3-green) ![SQLite](https://img.shields.io/badge/SQLite-3.0-lightgrey)


## 📌 Features

### 🔑 Authentication
- **Sign Up** – Create a new account.
- **Log In / Log Out** – Secure access to the platform.
- **Update Profile** – Manage personal details easily.
- **Role-based Access** - Different permissions for users, organizers, and admins
-- **Session Management** - Secure token-based authentication

### 📅 Browse Events
- View upcoming events in an organized list.
- Search events by name, date, or category.
- Filter events (e.g., concerts, conferences, workshops).

### 📝 Event Details
- Event title, description, location, date, and time.
- Ticket price and availability.
- Organizer information included for clarity.

### 🎟️ RSVP / Registration
- Register/RSVP for an event with one click.
- Cancel RSVP if plans change.

## 🏗️ Tech Stack

### Frontend
- **React 18** - Modern UI framework with hooks
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **Lucide React** - Modern icon library
- **CSS3** - Responsive design with animations

### Backend
- **Flask** - Python web framework
- **SQLAlchemy** - Database ORM
- **JWT** - JSON Web Token authentication
- **RESTful API** - Structured API endpoints

### Database
- **SQLite** - Development database (easily upgradable to PostgreSQL/MySQL)

### Payment Integration
- **M-Pesa API** - Safaricom payment processing
- **SSL Encryption** - Secure payment transactions 

## ⚙️ Installation & Setup

### 1. Clone the Repository
#### Backend Setup
```bash
git clone https://github.com/your-username/event-management-system.git
cd event-management-system
```

### 2. Create & Activate Virtual Environment
```bash
python -m venv venv
source venv/bin/activate   # On macOS/Linux
venv\Scripts\activate      # On Windows
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Set Up the Database
Run migrations and seed the database with sample events:
```bash
flask db upgrade
python server/seed.py
```

### 5. Run the Server
```bash
flask run
```

#### Frontend Setup
```bash
# Navigate to frontend directory
cd eventhub-frontend 

# Install Node.js dependencies
npm install

# Start development server
npm run dev
```


The application will be available at:
<br>
Frontend: http://localhost:3000
<br>
Backend API: http://localhost:5000

## 👩‍💻 Author

Developed with ❤️ by Samuel Soita, Hafifa Hussein

- 📧 Email: hafifahussein5@gmail.com
- 🌐 GitHub: https://github.com/Samuel-soita