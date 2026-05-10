from sqlalchemy import inspect, text
from flask import Flask
from flask_cors import CORS
from flask_jwt_extended import JWTManager

from config import Config
from models import db, User
from werkzeug.security import generate_password_hash


def _ensure_sqlite_columns(app):
    uri = str(app.config.get("SQLALCHEMY_DATABASE_URI", ""))
    if "sqlite" not in uri:
        return
    insp = inspect(db.engine)
    trip_cols = {c["name"] for c in insp.get_columns("trips")}
    if "cover_image_url" not in trip_cols:
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE trips ADD COLUMN cover_image_url TEXT"))
    user_cols = {c["name"] for c in insp.get_columns("users")}
    if "avatar_url" not in user_cols:
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN avatar_url TEXT"))
    if "language" not in user_cols:
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN language VARCHAR(10)"))
    user_cols = {c["name"] for c in insp.get_columns("users")}
    if "is_admin" not in user_cols:
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0"))
    if "activities" in insp.get_table_names():
        act_cols = {c["name"] for c in insp.get_columns("activities")}
        if "activity_date" not in act_cols:
            with db.engine.begin() as conn:
                conn.execute(text("ALTER TABLE activities ADD COLUMN activity_date VARCHAR(20)"))


def _ensure_admin_user(app):
    with app.app_context():
        email = (app.config.get("ADMIN_EMAIL") or Config.ADMIN_EMAIL).strip().lower()
        password = app.config.get("ADMIN_PASSWORD") or Config.ADMIN_PASSWORD
        user = User.query.filter_by(email=email).first()
        if user:
            if not user.is_admin:
                user.is_admin = True
                db.session.commit()
            return
        admin = User(
            name="Platform Admin",
            email=email,
            password_hash=generate_password_hash(password),
            language="en",
            is_admin=True,
        )
        db.session.add(admin)
        db.session.commit()


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    db.init_app(app)
    CORS(
        app,
        origins=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ],
        supports_credentials=True,
    )
    JWTManager(app)

    from routes.auth import auth_bp
    from routes.trips import trips_bp
    from routes.stops import stops_bp
    from routes.activities import activities_bp
    from routes.budget import budget_bp
    from routes.checklist import checklist_bp
    from routes.notes import notes_bp
    from routes.cities import cities_bp
    from routes.admin import admin_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(trips_bp, url_prefix="/api/trips")
    app.register_blueprint(stops_bp, url_prefix="/api/stops")
    app.register_blueprint(activities_bp, url_prefix="/api/activities")
    app.register_blueprint(budget_bp, url_prefix="/api/budget")
    app.register_blueprint(checklist_bp, url_prefix="/api/checklist")
    app.register_blueprint(notes_bp, url_prefix="/api/notes")
    app.register_blueprint(cities_bp, url_prefix="/api/cities")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")

    with app.app_context():
        db.create_all()
        _ensure_sqlite_columns(app)
        _ensure_admin_user(app)

    return app


if __name__ == "__main__":
    application = create_app()
    application.run(debug=True, host="127.0.0.1", port=5000)
