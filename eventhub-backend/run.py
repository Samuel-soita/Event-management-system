from app import create_app
from flask_cors import CORS

app = create_app()

if __name__ == "__main__":
    # Runs the Flask server for testing
    app.run(debug=True)
