from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models import db, Trip, Note, Stop

notes_bp = Blueprint("notes", __name__)


def _note_dict(n):
    return {
        "id": n.id,
        "trip_id": n.trip_id,
        "stop_id": n.stop_id,
        "content": n.content,
        "created_at": n.created_at.isoformat() if n.created_at else None,
    }


def _owns_trip(uid, trip_id):
    trip = Trip.query.get(trip_id)
    return trip if trip and trip.user_id == uid else None


@notes_bp.route("/<int:trip_id>", methods=["GET"])
@jwt_required()
def list_notes(trip_id):
    uid = int(get_jwt_identity())
    if not _owns_trip(uid, trip_id):
        return jsonify({"error": "Trip not found"}), 404
    rows = Note.query.filter_by(trip_id=trip_id).order_by(Note.created_at.desc()).all()
    return jsonify([_note_dict(n) for n in rows]), 200


@notes_bp.route("", methods=["POST"])
@jwt_required()
def create_note():
    uid = int(get_jwt_identity())
    data = request.get_json() or {}
    trip_id = data.get("trip_id")
    if trip_id is None:
        return jsonify({"error": "trip_id is required"}), 400
    if not _owns_trip(uid, trip_id):
        return jsonify({"error": "Trip not found"}), 404
    content = (data.get("content") or "").strip()
    if not content:
        return jsonify({"error": "content is required"}), 400
    stop_id = data.get("stop_id")
    if stop_id is not None:
        stop_id = int(stop_id)
        st = Stop.query.get(stop_id)
        if not st or st.trip_id != trip_id:
            return jsonify({"error": "stop_id must belong to this trip"}), 400
    row = Note(trip_id=trip_id, stop_id=stop_id, content=content)
    db.session.add(row)
    db.session.commit()
    return jsonify(_note_dict(row)), 201


@notes_bp.route("/<int:note_id>", methods=["PUT"])
@jwt_required()
def update_note(note_id):
    uid = int(get_jwt_identity())
    row = Note.query.get(note_id)
    if not row:
        return jsonify({"error": "Note not found"}), 404
    if not _owns_trip(uid, row.trip_id):
        return jsonify({"error": "Forbidden"}), 403
    data = request.get_json() or {}
    content = (data.get("content") or "").strip()
    if not content:
        return jsonify({"error": "content is required"}), 400
    row.content = content
    if "stop_id" in data:
        sid = data.get("stop_id")
        if sid is None:
            row.stop_id = None
        else:
            sid = int(sid)
            st = Stop.query.get(sid)
            if not st or st.trip_id != row.trip_id:
                return jsonify({"error": "stop_id must belong to this trip"}), 400
            row.stop_id = sid
    db.session.commit()
    return jsonify(_note_dict(row)), 200


@notes_bp.route("/<int:note_id>", methods=["DELETE"])
@jwt_required()
def delete_note(note_id):
    uid = int(get_jwt_identity())
    row = Note.query.get(note_id)
    if not row:
        return jsonify({"error": "Note not found"}), 404
    if not _owns_trip(uid, row.trip_id):
        return jsonify({"error": "Forbidden"}), 403
    db.session.delete(row)
    db.session.commit()
    return jsonify({"message": "Note deleted"}), 200
