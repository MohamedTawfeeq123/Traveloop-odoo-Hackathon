from sqlalchemy import func
from flask import Blueprint, request, jsonify

from models import City

cities_bp = Blueprint("cities", __name__)


def _city_dict(c):
    return {
        "id": c.id,
        "name": c.name,
        "country": c.country,
        "region": c.region,
        "cost_index": c.cost_index,
        "popularity_score": c.popularity_score,
        "description": c.description,
    }


@cities_bp.route("", methods=["GET"])
def list_cities():
    q = City.query
    search = request.args.get("search", type=str, default="") or ""
    region = request.args.get("region", type=str, default="") or ""
    country = request.args.get("country", type=str, default="") or ""
    if search.strip():
        term = f"%{search.strip().lower()}%"
        q = q.filter(func.lower(City.name).like(term))
    if region.strip():
        q = q.filter(func.lower(City.region) == region.strip().lower())
    if country.strip():
        q = q.filter(func.lower(City.country) == country.strip().lower())
    cities = q.order_by(City.name).all()
    return jsonify([_city_dict(c) for c in cities]), 200
