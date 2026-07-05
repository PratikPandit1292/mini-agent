from zoneinfo import ZoneInfo
from datetime import datetime, timedelta
import requests

# ---- 1. Calculator ----
def calculator(expression: str) -> dict:
    try:
        allowed_chars = "0123456789+-*/(). "
        if not all(c in allowed_chars for c in expression):
            return {"expression": expression, "result": "Error: invalid characters"}
        result = str(eval(expression))
        return {"expression": expression, "result": result}
    except Exception as e:
        return {"expression": expression, "result": f"Error: {str(e)}"}


# ---- 2. Weather ----
def geocode_city(city: str) -> dict | None:
    """Looks up lat/lon/timezone for any city name using Open-Meteo's free geocoding API."""
    try:
        url = "https://geocoding-api.open-meteo.com/v1/search"
        params = {"name": city, "count": 1}
        resp = requests.get(url, params=params, timeout=5).json()
        results = resp.get("results")
        if not results:
            return None
        r = results[0]
        return {
            "name": r["name"],
            "country": r.get("country", ""),
            "latitude": r["latitude"],
            "longitude": r["longitude"],
            "timezone": r["timezone"],
        }
    except Exception:
        return None


WEATHER_CODE_MAP = {
    range(0, 1): "sunny",
    range(1, 4): "cloudy",
    range(45, 49): "cloudy",
    range(51, 68): "rainy",
    range(71, 87): "rainy",
    range(95, 100): "rainy",
}

def map_weather_code(code: int) -> str:
    for r, label in WEATHER_CODE_MAP.items():
        if code in r:
            return label
    return "cloudy"


def get_weather(city: str) -> dict:
    location = geocode_city(city)
    if not location:
        return {"city": city, "tempC": 0, "condition": "cloudy", "humidity": 0, "error": "City not found"}

    try:
        url = "https://api.open-meteo.com/v1/forecast"
        params = {
            "latitude": location["latitude"],
            "longitude": location["longitude"],
            "current": "temperature_2m,relative_humidity_2m,weather_code",
        }
        resp = requests.get(url, params=params, timeout=5).json()
        current = resp["current"]

        return {
            "city": location["name"],
            "tempC": round(current["temperature_2m"]),
            "condition": map_weather_code(current["weather_code"]),
            "humidity": round(current["relative_humidity_2m"]),
        }
    except Exception as e:
        return {"city": city, "tempC": 0, "condition": "cloudy", "humidity": 0, "error": str(e)}


def get_current_time(city: str) -> dict:
    location = geocode_city(city)
    if not location:
        return {"city": city, "time": "Unknown", "date": "", "isDaytime": True, "error": "City not found"}

    now = datetime.now(ZoneInfo(location["timezone"]))
    return {
        "city": location["name"],
        "time": now.strftime("%I:%M %p").lstrip("0"),
        "date": now.strftime("%d %B %Y"),
        "isDaytime": 6 <= now.hour < 18,
    }


# ---- 4. Wikipedia ----
def wikipedia_search(query: str) -> dict:
    headers = {"User-Agent": "MiniAgentProject/1.0 (learning project)"}
    try:
        search_url = "https://en.wikipedia.org/w/api.php"
        search_params = {"action": "query", "list": "search", "srsearch": query, "format": "json"}
        search_resp = requests.get(search_url, params=search_params, headers=headers, timeout=5)
        results = search_resp.json().get("query", {}).get("search", [])
        if not results:
            return {"title": query, "extract": f"No Wikipedia page found for '{query}'.", "url": ""}

        title = results[0]["title"]

        # Get the full intro section (not just the short teaser)
        extract_params = {
            "action": "query",
            "prop": "extracts",
            "exintro": True,
            "explaintext": True,
            "titles": title,
            "format": "json",
        }
        extract_resp = requests.get(search_url, params=extract_params, headers=headers, timeout=5)
        pages = extract_resp.json().get("query", {}).get("pages", {})
        page = next(iter(pages.values()))
        extract = page.get("extract", "No summary available.")

        return {
            "title": title,
            "extract": extract,
            "url": f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}",
        }
    except Exception as e:
        return {"title": query, "extract": f"Error: {str(e)}", "url": ""}


# ---- 5. Currency conversion ----
def convert_currency(amount: float, from_currency: str, to_currency: str) -> dict:
    from_currency = from_currency.upper()
    to_currency = to_currency.upper()
    try:
        url = f"https://api.frankfurter.app/latest?amount={amount}&from={from_currency}&to={to_currency}"
        resp = requests.get(url, timeout=5).json()
        converted = resp["rates"][to_currency]
        rate = round(converted / amount, 4)

        # Fetch last 7 days for the sparkline trend
        end = datetime.now().date()
        start = end - timedelta(days=7)
        hist_url = f"https://api.frankfurter.app/{start}..{end}?from={from_currency}&to={to_currency}"
        hist_resp = requests.get(hist_url, timeout=5).json()
        trend = [v[to_currency] for v in hist_resp.get("rates", {}).values()]
        if not trend:
            trend = [rate] * 7

        return {
            "amount": amount,
            "from": from_currency,
            "to": to_currency,
            "converted": round(converted, 2),
            "rate": rate,
            "trend": trend,
        }
    except Exception as e:
        return {
            "amount": amount, "from": from_currency, "to": to_currency,
            "converted": 0, "rate": 0, "trend": [0], "error": str(e),
        }
    

