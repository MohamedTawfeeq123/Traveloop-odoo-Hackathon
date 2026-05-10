from sqlalchemy import func
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, Trip, Stop, Note

stops_bp = Blueprint("stops", __name__)


def _owns_trip(uid, trip_id):
    trip = Trip.query.get(trip_id)
    return trip if trip and trip.user_id == uid else None


@stops_bp.route("", methods=["POST"])
@jwt_required()
def create_stop():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}
    trip_id = data.get("trip_id")
    if trip_id is None:
        return jsonify({"error": "trip_id is required"}), 400
    trip = _owns_trip(uid, trip_id)
    if not trip:
        return jsonify({"error": "Trip not found"}), 404
    city = (data.get("city") or "").strip()
    if not city:
        return jsonify({"error": "city is required"}), 400
    max_order = db.session.query(func.max(Stop.order_index)).filter_by(trip_id=trip_id).scalar()
    next_order = (max_order or 0) + 1
    stop = Stop(
        trip_id=trip_id,
        city=city,
        country=data.get("country"),
        arrival_date=data.get("arrival_date"),
        departure_date=data.get("departure_date"),
        order_index=next_order,
    )
    db.session.add(stop)
    db.session.commit()
    return (
        jsonify(
            {
                "id": stop.id,
                "trip_id": stop.trip_id,
                "city": stop.city,
                "country": stop.country,
                "arrival_date": stop.arrival_date,
                "departure_date": stop.departure_date,
                "order_index": stop.order_index,
            }
        ),
        201,
    )


@stops_bp.route("/<int:stop_id>", methods=["PUT"])
@jwt_required()
def update_stop(stop_id):
    uid = int(get_jwt_identity())
    stop = Stop.query.get(stop_id)
    if not stop:
        return jsonify({"error": "Stop not found"}), 404
    trip = _owns_trip(uid, stop.trip_id)
    if not trip:
        return jsonify({"error": "Forbidden"}), 403
    data = request.get_json() or {}
    if "city" in data:
        c = (data.get("city") or "").strip()
        if not c:
            return jsonify({"error": "city cannot be empty"}), 400
        stop.city = c
    if "country" in data:
        stop.country = data.get("country")
    if "arrival_date" in data:
        stop.arrival_date = data.get("arrival_date")
    if "departure_date" in data:
        stop.departure_date = data.get("departure_date")
    if "order_index" in data and data.get("order_index") is not None:
        stop.order_index = int(data.get("order_index"))
    db.session.commit()
    return (
        jsonify(
            {
                "id": stop.id,
                "trip_id": stop.trip_id,
                "city": stop.city,
                "country": stop.country,
                "arrival_date": stop.arrival_date,
                "departure_date": stop.departure_date,
                "order_index": stop.order_index,
            }
        ),
        200,
    )


@stops_bp.route("/<int:stop_id>", methods=["DELETE"])
@jwt_required()
def delete_stop(stop_id):
    uid = int(get_jwt_identity())
    stop = Stop.query.get(stop_id)
    if not stop:
        return jsonify({"error": "Stop not found"}), 404
    if not _owns_trip(uid, stop.trip_id):
        return jsonify({"error": "Forbidden"}), 403
    for note in Note.query.filter_by(stop_id=stop_id).all():
        note.stop_id = None
    db.session.delete(stop)
    db.session.commit()
    return jsonify({"message": "Stop deleted"}), 200
