from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    avatar_url = db.Column(db.Text)
    language = db.Column(db.String(10), default="en")
    is_admin = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    trips = db.relationship(
        "Trip",
        backref="user",
        lazy=True,
        cascade="all, delete-orphan",
    )


class Trip(db.Model):
    __tablename__ = "trips"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    cover_image_url = db.Column(db.Text)
    start_date = db.Column(db.String(20))
    end_date = db.Column(db.String(20))
    is_public = db.Column(db.Boolean, default=False)
    share_token = db.Column(db.String(100), unique=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    stops = db.relationship(
        "Stop",
        backref="trip",
        lazy=True,
        cascade="all, delete-orphan",
    )
    budget_items = db.relationship(
        "Budget",
        backref="trip",
        lazy=True,
        cascade="all, delete-orphan",
    )
    checklist_items = db.relationship(
        "ChecklistItem",
        backref="trip",
        lazy=True,
        cascade="all, delete-orphan",
    )
    notes = db.relationship(
        "Note",
        backref="trip",
        lazy=True,
        cascade="all, delete-orphan",
    )


class Stop(db.Model):
    __tablename__ = "stops"
    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id"), nullable=False)
    city = db.Column(db.String(100), nullable=False)
    country = db.Column(db.String(100))
    arrival_date = db.Column(db.String(20))
    departure_date = db.Column(db.String(20))
    order_index = db.Column(db.Integer, default=0)
    activities = db.relationship(
        "Activity",
        backref="stop",
        lazy=True,
        cascade="all, delete-orphan",
    )


class Activity(db.Model):
    __tablename__ = "activities"
    id = db.Column(db.Integer, primary_key=True)
    stop_id = db.Column(db.Integer, db.ForeignKey("stops.id"), nullable=False)
    name = db.Column(db.String(200), nullable=False)
    type = db.Column(db.String(50))
    cost = db.Column(db.Float, default=0)
    duration_minutes = db.Column(db.Integer, default=60)
    time_of_day = db.Column(db.String(20))
    activity_date = db.Column(db.String(20))
    description = db.Column(db.Text)


class Budget(db.Model):
    __tablename__ = "budgets"
    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id"), nullable=False)
    category = db.Column(db.String(50), nullable=False)
    amount = db.Column(db.Float, default=0)


class ChecklistItem(db.Model):
    __tablename__ = "checklist_items"
    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id"), nullable=False)
    item_name = db.Column(db.String(200), nullable=False)
    category = db.Column(db.String(50), default="other")
    is_packed = db.Column(db.Boolean, default=False)


class Note(db.Model):
    __tablename__ = "notes"
    id = db.Column(db.Integer, primary_key=True)
    trip_id = db.Column(db.Integer, db.ForeignKey("trips.id"), nullable=False)
    stop_id = db.Column(db.Integer, db.ForeignKey("stops.id"), nullable=True)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class City(db.Model):
    __tablename__ = "cities"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    country = db.Column(db.String(100))
    region = db.Column(db.String(100))
    cost_index = db.Column(db.Integer, default=3)
    popularity_score = db.Column(db.Integer, default=50)
    description = db.Column(db.Text)
