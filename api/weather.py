"""The weather where the visitor is, for the sky of the 3D world.

The place comes from the host's own estimate of the visitor's city, so the page never asks for a
location. It is rounded to about 50 km before it goes to the weather service, which sees this
server and not the visitor. Nothing is stored or written to the log.
"""
import json
from http.server import BaseHTTPRequestHandler
from urllib.parse import urlencode
from urllib.request import urlopen

SOURCE = "https://api.open-meteo.com/v1/forecast"
TIMEOUT_SECONDS = 4


def place(headers):
    """Latitude and longitude to the nearest half degree, or None."""
    try:
        latitude = float(headers.get("x-vercel-ip-latitude", ""))
        longitude = float(headers.get("x-vercel-ip-longitude", ""))
    except ValueError:
        return None
    if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
        return None
    return round(latitude * 2) / 2, round(longitude * 2) / 2


def hour_of(moment):
    """'2027-01-01T06:42' becomes 6.7."""
    hours, minutes = moment.split("T")[1].split(":")[:2]
    return round(int(hours) + int(minutes) / 60, 2)


def summary(data):
    now, day = data["current"], data["daily"]
    return {
        "code": now["weather_code"],
        "clouds": now["cloud_cover"],
        "wind": now["wind_speed_10m"],
        "temperature": round(now["temperature_2m"]),
        "sunrise": hour_of(day["sunrise"][0]),
        "sunset": hour_of(day["sunset"][0]),
    }


def fetch(latitude, longitude):
    query = urlencode({
        "latitude": latitude,
        "longitude": longitude,
        "current": "temperature_2m,weather_code,cloud_cover,wind_speed_10m",
        "daily": "sunrise,sunset",
        "forecast_days": 1,
        "timezone": "auto",
    })
    with urlopen(f"{SOURCE}?{query}", timeout=TIMEOUT_SECONDS) as reply:
        return json.load(reply)


def respond(headers, load=fetch):
    where = place(headers)
    if where is None:
        return 404, {"error": "The place is not known."}
    try:
        return 200, summary(load(*where))
    except (OSError, ValueError, KeyError, IndexError, TypeError):
        return 502, {"error": "The weather service did not answer."}


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        status, body = respond(self.headers)
        data = json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        # Private: another visitor is somewhere else.
        self.send_header("Cache-Control", "private, max-age=900" if status == 200 else "no-store")
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        """Places are not written to the log."""
