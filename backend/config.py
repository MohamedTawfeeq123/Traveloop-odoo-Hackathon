import os


class Config:
    SECRET_KEY = "traveloop-secret-2024"
    JWT_SECRET_KEY = "traveloop-jwt-2024"
    SQLALCHEMY_DATABASE_URI = "sqlite:///traveloop.db"
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    ADMIN_EMAIL = (os.environ.get("TRAVELOOP_ADMIN_EMAIL") or "admin@traveloop.local").strip().lower()
    ADMIN_PASSWORD = os.environ.get("TRAVELOOP_ADMIN_PASSWORD") or "TraveloopAdmin2024!"
