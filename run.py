from app import create_app
from flask_cors import CORS

app = create_app()

if __name__ == "__main__":
    CORS(app, resources={r"/api/*": {"origins": ["http://localhost:3000", 
                                    "https://event-management-system-five-topaz.vercel.app"]}})
    # Runs the Flask server for testing
    app.run(debug=True)
