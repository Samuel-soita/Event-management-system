from app import create_app

app = create_app()

if __name__ == "__main__":
    # Runs the Flask server for testing
    app.run(debug=True)
