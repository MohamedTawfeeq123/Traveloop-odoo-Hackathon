from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, Trip, Budget

budget_bp = Blueprint("budget", __name__)


def _budget_dict(b):
    return {"id": b.id, "trip_id": b.trip_id, "category": b.category, "amount": b.amount}


def _owns_trip(uid, trip_id):
    trip = Trip.query.get(trip_id)
    return trip if trip and trip.user_id == uid else None


@budget_bp.route("/<int:trip_id>", methods=["GET"])
@jwt_required()
def list_budget(trip_id):
    uid = int(get_jwt_identity())
    if not _owns_trip(uid, trip_id):
        return jsonify({"error": "Trip not found"}), 404
    rows = Budget.query.filter_by(trip_id=trip_id).order_by(Budget.id).all()
    return jsonify([_budget_dict(b) for b in rows]), 200


@budget_bp.route("", methods=["POST"])
@jwt_required()
def create_budget():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}
    trip_id = data.get("trip_id")
    if trip_id is None:
        return jsonify({"error": "trip_id is required"}), 400
    if not _owns_trip(uid, trip_id):
        return jsonify({"error": "Trip not found"}), 404
    category = (data.get("category") or "").strip()
    if not category:
        return jsonify({"error": "category is required"}), 400
    amount = float(data.get("amount") or 0)
    row = Budget(trip_id=trip_id, category=category, amount=amount)
    db.session.add(row)
    db.session.commit()
    return jsonify(_budget_dict(row)), 201


@budget_bp.route("/<int:budget_id>", methods=["PUT"])
@jwt_required()
def update_budget(budget_id):
    uid = int(get_jwt_identity())
    row = Budget.query.get(budget_id)
    if not row:
        return jsonify({"error": "Budget entry not found"}), 404
    if not _owns_trip(uid, row.trip_id):
        return jsonify({"error": "Forbidden"}), 403
    data = request.get_json() or {}
    if "amount" in data:
        row.amount = float(data.get("amount") or 0)
    if "category" in data:
        c = (data.get("category") or "").strip()
        if c:
            row.category = c
    db.session.commit()
    return jsonify(_budget_dict(row)), 200


@budget_bp.route("/<int:budget_id>", methods=["DELETE"])
@jwt_required()
def delete_budget(budget_id):
    uid = int(get_jwt_identity())
    row = Budget.query.get(budget_id)
    if not row:
        return jsonify({"error": "Budget entry not found"}), 404
    if not _owns_trip(uid, row.trip_id):
        return jsonify({"error": "Forbidden"}), 403
    db.session.delete(row)
    db.session.commit()
    return jsonify({"message": "Budget entry deleted"}), 200
