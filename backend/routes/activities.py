from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, Trip, Stop, Activity

activities_bp = Blueprint("activities", __name__)


def _activity_dict(a):
    return {
        "id": a.id,
        "stop_id": a.stop_id,
        "name": a.name,
        "type": a.type,
        "cost": a.cost,
        "duration_minutes": a.duration_minutes,
        "time_of_day": a.time_of_day,
        "activity_date": a.activity_date,
        "description": a.description,
    }


def _validate_activity_date_for_stop(stop, date_str):
    if not date_str:
        return None
    ds = str(date_str).strip()
    if len(ds) != 10:
        return "activity_date must be YYYY-MM-DD"
    a = stop.arrival_date
    d = stop.departure_date or stop.arrival_date
    if a and ds < a:
        return "activity_date is before stop arrival"
    if d and ds > d:
        return "activity_date is after stop departure"
    return None


def _user_owns_activity(uid, activity):
    stop = Stop.query.get(activity.stop_id)
    if not stop:
        return False
    trip = Trip.query.get(stop.trip_id)
    return trip and trip.user_id == uid


@activities_bp.route("", methods=["GET"])
def list_activities():
    q = Activity.query
    stop_id = request.args.get("stop_id", type=int)
    if stop_id is not None:
        q = q.filter_by(stop_id=stop_id)
    activities = q.order_by(Activity.id).all()
    return jsonify([_activity_dict(a) for a in activities]), 200


@activities_bp.route("", methods=["POST"])
@jwt_required()
def create_activity():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}
    stop_id = data.get("stop_id")
    if stop_id is None:
        return jsonify({"error": "stop_id is required"}), 400
    stop = Stop.query.get(stop_id)
    if not stop:
        return jsonify({"error": "Stop not found"}), 404
    trip = Trip.query.get(stop.trip_id)
    if not trip or trip.user_id != uid:
        return jsonify({"error": "Forbidden"}), 403
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "name is required"}), 400
    ad_raw = data.get("activity_date")
    ad = ad_raw.strip() if isinstance(ad_raw, str) and ad_raw.strip() else None
    if ad:
        err = _validate_activity_date_for_stop(stop, ad)
        if err:
            return jsonify({"error": err}), 400
    elif stop.arrival_date:
        ad = stop.arrival_date
    act = Activity(
        stop_id=stop_id,
        name=name,
        type=data.get("type"),
        cost=float(data.get("cost") or 0),
        duration_minutes=int(data.get("duration_minutes") or 60),
        time_of_day=data.get("time_of_day"),
        activity_date=ad,
        description=data.get("description"),
    )
    db.session.add(act)
    db.session.commit()
    return jsonify(_activity_dict(act)), 201


@activities_bp.route("/<int:activity_id>", methods=["PUT"])
@jwt_required()
def update_activity(activity_id):
    uid = int(get_jwt_identity())
    act = Activity.query.get(activity_id)
    if not act:
        return jsonify({"error": "Activity not found"}), 404
    if not _user_owns_activity(uid, act):
        return jsonify({"error": "Forbidden"}), 403
    data = request.get_json() or {}
    if "name" in data:
        n = (data.get("name") or "").strip()
        if not n:
            return jsonify({"error": "name cannot be empty"}), 400
        act.name = n
    if "type" in data:
        act.type = data.get("type")
    if "cost" in data:
        act.cost = float(data.get("cost") or 0)
    if "duration_minutes" in data:
        act.duration_minutes = int(data.get("duration_minutes") or 60)
    if "time_of_day" in data:
        act.time_of_day = data.get("time_of_day")
    if "description" in data:
        act.description = data.get("description")
    if "activity_date" in data:
        ad_raw = data.get("activity_date")
        if ad_raw is None or ad_raw == "":
            act.activity_date = None
        else:
            ad = str(ad_raw).strip()
            st = Stop.query.get(act.stop_id)
            if not st:
                return jsonify({"error": "Stop not found"}), 404
            err = _validate_activity_date_for_stop(st, ad)
            if err:
                return jsonify({"error": err}), 400
            act.activity_date = ad
    db.session.commit()
    return jsonify(_activity_dict(act)), 200


@activities_bp.route("/<int:activity_id>", methods=["DELETE"])
@jwt_required()
def delete_activity(activity_id):
    uid = int(get_jwt_identity())
    act = Activity.query.get(activity_id)
    if not act:
        return jsonify({"error": "Activity not found"}), 404
    if not _user_owns_activity(uid, act):
        return jsonify({"error": "Forbidden"}), 403
    db.session.delete(act)
    db.session.commit()
    return jsonify({"message": "Activity deleted"}), 200
