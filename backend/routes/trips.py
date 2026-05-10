import uuid
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, Trip, Stop

trips_bp = Blueprint("trips", __name__)


def _activity_to_dict(a):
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


def _stop_to_dict(s, include_activities=False):
    out = {
        "id": s.id,
        "trip_id": s.trip_id,
        "city": s.city,
        "country": s.country,
        "arrival_date": s.arrival_date,
        "departure_date": s.departure_date,
        "order_index": s.order_index,
    }
    if include_activities:
        acts = sorted(s.activities, key=lambda x: x.id)
        out["activities"] = [_activity_to_dict(a) for a in acts]
    return out


def _trip_list_dict(t):
    stop_count = len(t.stops) if t.stops else Stop.query.filter_by(trip_id=t.id).count()
    return {
        "id": t.id,
        "name": t.name,
        "description": t.description,
        "cover_image_url": t.cover_image_url,
        "start_date": t.start_date,
        "end_date": t.end_date,
        "stop_count": stop_count,
    }


def _trip_detail_dict(t):
    stops = sorted(t.stops, key=lambda s: (s.order_index, s.id))
    return {
        "id": t.id,
        "user_id": t.user_id,
        "name": t.name,
        "description": t.description,
        "cover_image_url": t.cover_image_url,
        "start_date": t.start_date,
        "end_date": t.end_date,
        "is_public": t.is_public,
        "share_token": t.share_token,
        "created_at": t.created_at.isoformat() if t.created_at else None,
        "stops": [_stop_to_dict(s, include_activities=True) for s in stops],
    }


def _trip_shared_dict(t):
    return _trip_detail_dict(t)


@trips_bp.route("", methods=["GET"])
@jwt_required()
def list_trips():
    uid = int(get_jwt_identity())
    trips = Trip.query.filter_by(user_id=uid).order_by(Trip.created_at.desc()).all()
    return jsonify([_trip_list_dict(t) for t in trips]), 200


@trips_bp.route("", methods=["POST"])
@jwt_required()
def create_trip():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    if not name:
        return jsonify({"error": "name is required"}), 400
    cover = data.get("cover_image_url")
    if isinstance(cover, str) and len(cover) > 600000:
        return jsonify({"error": "Cover image is too large"}), 400
    trip = Trip(
        user_id=uid,
        name=name,
        description=data.get("description"),
        cover_image_url=cover if isinstance(cover, str) else None,
        start_date=data.get("start_date"),
        end_date=data.get("end_date"),
        is_public=bool(data.get("is_public", False)),
    )
    db.session.add(trip)
    db.session.commit()
    return jsonify(_trip_list_dict(trip)), 201


@trips_bp.route("/shared/<token>", methods=["GET"])
def get_shared_trip(token):
    trip = Trip.query.filter_by(share_token=token, is_public=True).first()
    if not trip:
        return jsonify({"error": "Trip not found or is private"}), 404
    return jsonify(_trip_shared_dict(trip)), 200


@trips_bp.route("/<int:trip_id>", methods=["GET"])
@jwt_required()
def get_trip(trip_id):
    uid = int(get_jwt_identity())
    trip = Trip.query.get(trip_id)
    if not trip or trip.user_id != uid:
        return jsonify({"error": "Trip not found"}), 404
    return jsonify(_trip_detail_dict(trip)), 200


@trips_bp.route("/<int:trip_id>", methods=["PUT"])
@jwt_required()
def update_trip(trip_id):
    uid = int(get_jwt_identity())
    trip = Trip.query.get(trip_id)
    if not trip or trip.user_id != uid:
        return jsonify({"error": "Trip not found"}), 404
    data = request.get_json() or {}
    if "name" in data:
        n = (data.get("name") or "").strip()
        if not n:
            return jsonify({"error": "name cannot be empty"}), 400
        trip.name = n
    if "description" in data:
        trip.description = data.get("description")
    if "start_date" in data:
        trip.start_date = data.get("start_date")
    if "end_date" in data:
        trip.end_date = data.get("end_date")
    if "is_public" in data:
        trip.is_public = bool(data.get("is_public"))
    if "cover_image_url" in data:
        cover = data.get("cover_image_url")
        if isinstance(cover, str) and len(cover) > 600000:
            return jsonify({"error": "Cover image is too large"}), 400
        trip.cover_image_url = cover if isinstance(cover, str) else None
    db.session.commit()
    return jsonify(_trip_detail_dict(trip)), 200


@trips_bp.route("/<int:trip_id>", methods=["DELETE"])
@jwt_required()
def delete_trip(trip_id):
    uid = int(get_jwt_identity())
    trip = Trip.query.get(trip_id)
    if not trip or trip.user_id != uid:
        return jsonify({"error": "Trip not found"}), 404
    db.session.delete(trip)
    db.session.commit()
    return jsonify({"message": "Trip deleted"}), 200


@trips_bp.route("/<int:trip_id>/share", methods=["POST"])
@jwt_required()
def share_trip(trip_id):
    uid = int(get_jwt_identity())
    trip = Trip.query.get(trip_id)
    if not trip or trip.user_id != uid:
        return jsonify({"error": "Trip not found"}), 404
    trip.share_token = str(uuid.uuid4())
    trip.is_public = True
    db.session.commit()
    share_url = f"/shared/{trip.share_token}"
    return jsonify({"share_url": share_url, "share_token": trip.share_token}), 200
