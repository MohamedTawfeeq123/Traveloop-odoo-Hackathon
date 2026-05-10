from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, Trip, ChecklistItem

checklist_bp = Blueprint("checklist", __name__)


def _item_dict(i):
    return {
        "id": i.id,
        "trip_id": i.trip_id,
        "item_name": i.item_name,
        "category": i.category,
        "is_packed": i.is_packed,
    }


def _owns_trip(uid, trip_id):
    trip = Trip.query.get(trip_id)
    return trip if trip and trip.user_id == uid else None


@checklist_bp.route("/<int:trip_id>", methods=["GET"])
@jwt_required()
def list_checklist(trip_id):
    uid = int(get_jwt_identity())
    if not _owns_trip(uid, trip_id):
        return jsonify({"error": "Trip not found"}), 404
    items = ChecklistItem.query.filter_by(trip_id=trip_id).order_by(ChecklistItem.id).all()
    return jsonify([_item_dict(i) for i in items]), 200


@checklist_bp.route("", methods=["POST"])
@jwt_required()
def create_checklist():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}
    trip_id = data.get("trip_id")
    if trip_id is None:
        return jsonify({"error": "trip_id is required"}), 400
    if not _owns_trip(uid, trip_id):
        return jsonify({"error": "Trip not found"}), 404
    item_name = (data.get("item_name") or "").strip()
    if not item_name:
        return jsonify({"error": "item_name is required"}), 400
    category = (data.get("category") or "other").strip() or "other"
    row = ChecklistItem(trip_id=trip_id, item_name=item_name, category=category)
    db.session.add(row)
    db.session.commit()
    return jsonify(_item_dict(row)), 201


@checklist_bp.route("/<int:item_id>", methods=["PUT"])
@jwt_required()
def update_checklist(item_id):
    uid = int(get_jwt_identity())
    row = ChecklistItem.query.get(item_id)
    if not row:
        return jsonify({"error": "Item not found"}), 404
    if not _owns_trip(uid, row.trip_id):
        return jsonify({"error": "Forbidden"}), 403
    data = request.get_json() or {}
    if "is_packed" in data:
        row.is_packed = bool(data.get("is_packed"))
    if "item_name" in data:
        n = (data.get("item_name") or "").strip()
        if n:
            row.item_name = n
    if "category" in data:
        row.category = (data.get("category") or "other").strip() or "other"
    db.session.commit()
    return jsonify(_item_dict(row)), 200


@checklist_bp.route("/<int:item_id>", methods=["DELETE"])
@jwt_required()
def delete_checklist(item_id):
    uid = int(get_jwt_identity())
    row = ChecklistItem.query.get(item_id)
    if not row:
        return jsonify({"error": "Item not found"}), 404
    if not _owns_trip(uid, row.trip_id):
        return jsonify({"error": "Forbidden"}), 403
    db.session.delete(row)
    db.session.commit()
    return jsonify({"message": "Item deleted"}), 200
