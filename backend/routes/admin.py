from functools import wraps
from datetime import datetime, timedelta

from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func

from models import db, User, Trip, Stop, Activity, Note

admin_bp = Blueprint("admin", __name__)


def _admin_user():
    uid = int(get_jwt_identity())
    return User.query.get(uid)


def admin_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        u = _admin_user()
        if not u or not u.is_admin:
            return jsonify({"error": "Admin access required"}), 403
        return f(*args, **kwargs)

    return decorated


def _date_key(dt):
    if not dt:
        return None
    if hasattr(dt, "strftime"):
        return dt.strftime("%Y-%m-%d")
    return str(dt)[:10]


@admin_bp.route("/dashboard", methods=["GET"])
@jwt_required()
@admin_required
def dashboard():
    now = datetime.utcnow()
    day_14_ago = now - timedelta(days=14)
    month_6_ago = now - timedelta(days=186)

    users_total = User.query.count()
    trips_total = Trip.query.count()
    stops_total = Stop.query.count()
    activities_total = Activity.query.count()
    notes_total = Note.query.count()

    trips_recent = Trip.query.filter(Trip.created_at >= day_14_ago).count()
    users_recent = User.query.filter(User.created_at >= day_14_ago).count()

    trip_days = (
        db.session.query(func.date(Trip.created_at).label("d"), func.count(Trip.id))
        .filter(Trip.created_at >= day_14_ago)
        .group_by(func.date(Trip.created_at))
        .order_by(func.date(Trip.created_at))
        .all()
    )
    trips_per_day = [{"date": str(row[0]), "count": row[1]} for row in trip_days]

    user_days = (
        db.session.query(func.date(User.created_at).label("d"), func.count(User.id))
        .filter(User.created_at >= day_14_ago)
        .group_by(func.date(User.created_at))
        .order_by(func.date(User.created_at))
        .all()
    )
    users_per_day = [{"date": str(row[0]), "count": row[1]} for row in user_days]

    trips_by_month_rows = (
        db.session.query(
            func.strftime("%Y-%m", Trip.created_at).label("ym"),
            func.count(Trip.id),
        )
        .filter(Trip.created_at >= month_6_ago)
        .group_by(func.strftime("%Y-%m", Trip.created_at))
        .order_by(func.strftime("%Y-%m", Trip.created_at))
        .all()
    )
    trips_by_month = [{"month": row[0], "count": row[1]} for row in trips_by_month_rows]

    top_cities_rows = (
        db.session.query(Stop.city, func.count(Stop.id))
        .filter(Stop.city.isnot(None), Stop.city != "")
        .group_by(Stop.city)
        .order_by(func.count(Stop.id).desc())
        .limit(12)
        .all()
    )
    top_cities = [{"city": row[0], "count": row[1]} for row in top_cities_rows]

    top_activity_names_rows = (
        db.session.query(Activity.name, Activity.type, func.count(Activity.id))
        .group_by(Activity.name, Activity.type)
        .order_by(func.count(Activity.id).desc())
        .limit(15)
        .all()
    )
    top_activity_names = [
        {"name": row[0], "type": row[1] or "other", "count": row[2]} for row in top_activity_names_rows
    ]

    top_types_rows = (
        db.session.query(Activity.type, func.count(Activity.id))
        .filter(Activity.type.isnot(None), Activity.type != "")
        .group_by(Activity.type)
        .order_by(func.count(Activity.id).desc())
        .all()
    )
    top_activity_types = [{"type": row[0], "count": row[1]} for row in top_types_rows]

    users_rows = User.query.order_by(User.created_at.desc()).all()
    users_list = []
    for u in users_rows:
        trip_count = Trip.query.filter_by(user_id=u.id).count()
        users_list.append(
            {
                "id": u.id,
                "name": u.name,
                "email": u.email,
                "is_admin": bool(u.is_admin),
                "created_at": u.created_at.isoformat() if u.created_at else None,
                "trip_count": trip_count,
            }
        )

    return (
        jsonify(
            {
                "summary": {
                    "users": users_total,
                    "trips": trips_total,
                    "stops": stops_total,
                    "activities": activities_total,
                    "notes": notes_total,
                    "trips_last_14_days": trips_recent,
                    "users_last_14_days": users_recent,
                },
                "trips_per_day": trips_per_day,
                "users_per_day": users_per_day,
                "trips_by_month": trips_by_month,
                "top_cities": top_cities,
                "top_activity_names": top_activity_names,
                "top_activity_types": top_activity_types,
                "users": users_list,
            }
        ),
        200,
    )


@admin_bp.route("/users/<int:user_id>", methods=["DELETE"])
@jwt_required()
@admin_required
def delete_user(user_id):
    actor = _admin_user()
    target = User.query.get(user_id)
    if not target:
        return jsonify({"error": "User not found"}), 404
    if target.id == actor.id:
        return jsonify({"error": "You cannot delete your own account from the admin panel"}), 400
    if target.is_admin:
        other_admins = User.query.filter(User.is_admin.is_(True), User.id != target.id).count()
        if other_admins < 1:
            return jsonify({"error": "Cannot delete the last admin account"}), 400
    db.session.delete(target)
    db.session.commit()
    return jsonify({"message": "User deleted"}), 200


@admin_bp.route("/users/<int:user_id>/promote", methods=["POST"])
@jwt_required()
@admin_required
def promote_user(user_id):
    target = User.query.get(user_id)
    if not target:
        return jsonify({"error": "User not found"}), 404
    target.is_admin = True
    db.session.commit()
    return jsonify({"id": target.id, "is_admin": True}), 200


@admin_bp.route("/users/<int:user_id>/demote", methods=["POST"])
@jwt_required()
@admin_required
def demote_user(user_id):
    actor = _admin_user()
    target = User.query.get(user_id)
    if not target:
        return jsonify({"error": "User not found"}), 404
    if target.id == actor.id:
        return jsonify({"error": "You cannot demote yourself"}), 400
    admins = User.query.filter_by(is_admin=True).count()
    if target.is_admin and admins <= 1:
        return jsonify({"error": "Cannot demote the last admin"}), 400
    target.is_admin = False
    db.session.commit()
    return jsonify({"id": target.id, "is_admin": False}), 200
