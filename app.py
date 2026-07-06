from flask import (
    Flask,
    render_template,
    request,
    jsonify
)

import pandas as pd
import numpy as np
import joblib
import folium
from html import escape
from branca.colormap import LinearColormap
from folium.plugins import HeatMap, MarkerCluster

app = Flask(__name__)

# Load model
model = joblib.load(
    "model/traffic_emission_model.pkl"
)

# Load dataset
df = pd.read_csv("data/traffic_emission_final.csv")
street_locations = pd.read_csv(
    "data/street_locations.csv"
)

df["street"] = (
    df["street"]
    .fillna("Unknown")
    .str.strip()
)

street_locations["street"] = (
    street_locations["street"]
    .fillna("Unknown")
    .str.strip()
)

# Remove repeated copies of the same jam observation before calculating
# historical street averages.
unique_traffic_observations = df.drop_duplicates(
    subset=["jam_id", "pubMillis"]
)

street_emission_summary = (
    unique_traffic_observations
    .groupby(["city", "street"], as_index=False)
    .agg(
        estimated_co2=("estimated_co2", "mean"),
        avg_delay=("delay", "mean"),
        avg_speed=("speedKMH", "mean"),
        avg_level=("level", "mean"),
        sample_count=("estimated_co2", "size")
    )
)

del unique_traffic_observations

street_map_data = (
    street_locations[
        [
            "city",
            "street",
            "latitude",
            "longitude",
            "pubMillis"
        ]
    ]
    .merge(
        street_emission_summary,
        on=["city", "street"],
        how="inner"
    )
    .dropna(
        subset=[
            "latitude",
            "longitude",
            "estimated_co2"
        ]
    )
)

traffic_observations = df.drop_duplicates(
    subset=["jam_id", "pubMillis"]
).copy()


def format_hour(hour):
    hour = int(hour)
    suffix = "AM" if hour < 12 else "PM"
    display_hour = hour % 12 or 12
    return f"{display_hour}:00 {suffix}"


def calculate_peak_period(data):
    hourly_delay = data.groupby("hour")["delay"].mean()

    if hourly_delay.empty:
        return "No data"

    peak_hour = int(hourly_delay.idxmax())
    return (
        f"{format_hour(peak_hour)} – "
        f"{format_hour((peak_hour + 1) % 24)}"
    )


avg_delay = round(traffic_observations["delay"].mean(), 2)
avg_speed = round(traffic_observations["speedKMH"].mean(), 2)

avg_co2 = round(
    traffic_observations["estimated_co2"].mean(),
    2
)

top_city = (
    traffic_observations.groupby("city")["estimated_co2"]
      .mean()
      .idxmax()
)

peak_period = calculate_peak_period(traffic_observations)

cities = sorted(
    df["city"]
    .dropna()
    .unique()
    .tolist()
)

road_types = sorted(
    df["roadType"]
    .dropna()
    .astype(int)
    .unique()
    .tolist()
)

# The model was trained with label-encoded city names. Keep the numeric
# representation internal so prediction users can work with city names.
city_encodings = {
    city: encoded_value
    for encoded_value, city in enumerate(cities)
}

city_locations = {
    "Melaka": [2.1896, 102.2501],
    "Ayer Keroh": [2.2653, 102.2800],
    "Alor Gajah": [2.3804, 102.2089],
    "Bemban": [2.2750, 102.3740]
}

def create_city_emission_map_legacy():

    malaysia_map = folium.Map(
        location=[2.1896, 102.2501],
        zoom_start=10
    )

    city_data = (
        df.groupby("city")
          ["estimated_co2"]
          .mean()
          .reset_index()
    )

    for _, row in city_data.iterrows():

        city = row["city"]
        emission = row["estimated_co2"]

        if city not in city_locations:
            continue

        lat, lon = city_locations[city]

        color = "green"

        if emission > 100:
            color = "orange"

        if emission > 200:
            color = "red"

        folium.CircleMarker(
            location=[lat, lon],
            radius=15,
            popup=
            f"""
            <b>{city}</b><br>
            Avg CO₂: {emission:.2f}
            """,
            color=color,
            fill=True,
            fill_color=color
        ).add_to(malaysia_map)

    malaysia_map.save(
        "maps/emission_map.html"
    )

def create_emission_map():
    map_center = [
        street_map_data["latitude"].mean(),
        street_map_data["longitude"].mean()
    ]

    emission_map = folium.Map(
        location=map_center,
        zoom_start=11,
        tiles="CartoDB positron",
        control_scale=True
    )

    low_emission = float(
        street_map_data["estimated_co2"]
        .quantile(0.05)
    )
    high_emission = float(
        street_map_data["estimated_co2"]
        .quantile(0.95)
    )

    color_scale = LinearColormap(
        colors=[
            "#22c55e",
            "#facc15",
            "#f97316",
            "#dc2626"
        ],
        vmin=low_emission,
        vmax=high_emission,
        caption=(
            "Historical average estimated CO₂ "
            "(dataset model units)"
        )
    )
    color_scale.add_to(emission_map)

    heat_layer = folium.FeatureGroup(
        name="Estimated CO₂ heatmap",
        show=True
    )

    HeatMap(
        street_map_data[
            [
                "latitude",
                "longitude",
                "estimated_co2"
            ]
        ].values.tolist(),
        min_opacity=0.25,
        radius=18,
        blur=16,
        max_zoom=15
    ).add_to(heat_layer)

    heat_layer.add_to(emission_map)

    street_markers = MarkerCluster(
        name="Street details",
        show=True,
        disable_clustering_at_zoom=16
    )

    for row in street_map_data.itertuples(
        index=False
    ):
        capped_emission = min(
            max(
                float(row.estimated_co2),
                low_emission
            ),
            high_emission
        )
        marker_color = color_scale(
            capped_emission
        )

        coordinate_time = pd.to_datetime(
            row.pubMillis,
            unit="ms",
            errors="coerce",
            utc=True
        )
        observed_at = (
            coordinate_time.strftime(
                "%Y-%m-%d %H:%M UTC"
            )
            if not pd.isna(coordinate_time)
            else "Unknown"
        )

        popup_html = f"""
        <div style="min-width:240px">
            <strong>{escape(str(row.street))}</strong><br>
            {escape(str(row.city))}<br><br>
            <b>Average estimated CO₂:</b>
            {row.estimated_co2:.2f} model units<br>
            <b>Average delay:</b>
            {row.avg_delay:.1f} sec<br>
            <b>Average speed:</b>
            {row.avg_speed:.1f} km/h<br>
            <b>Average congestion level:</b>
            {row.avg_level:.1f} / 5<br>
            <b>Traffic samples:</b>
            {int(row.sample_count):,}<br>
            <b>Coordinate observation:</b>
            {observed_at}<br><br>
            <small>
                CO₂ is model-estimated from historical traffic records,
                not measured by an emissions sensor.
            </small>
        </div>
        """

        marker_html = (
            "<div style=\""
            "width:12px;height:12px;"
            "border-radius:50%;"
            f"background:{marker_color};"
            "border:2px solid white;"
            "box-shadow:0 1px 4px rgba(0,0,0,.45)"
            "\"></div>"
        )

        folium.Marker(
            location=[
                row.latitude,
                row.longitude
            ],
            tooltip=(
                f"{row.street}: "
                f"{row.estimated_co2:.2f}"
            ),
            popup=folium.Popup(
                popup_html,
                max_width=330
            ),
            icon=folium.DivIcon(
                html=marker_html
            )
        ).add_to(street_markers)

    street_markers.add_to(emission_map)

    folium.LayerControl(
        collapsed=False
    ).add_to(emission_map)

    emission_map.fit_bounds([
        [
            street_map_data["latitude"].min(),
            street_map_data["longitude"].min()
        ],
        [
            street_map_data["latitude"].max(),
            street_map_data["longitude"].max()
        ]
    ])

    return emission_map


emission_map_html = None


@app.route("/map")
def emission_map():
    global emission_map_html

    if emission_map_html is None:
        emission_map_html = (
            create_emission_map()
            .get_root()
            .render()
        )

    return emission_map_html
@app.route("/")
def dashboard():
    recommendations =get_recommendations()

    return render_template(
        "dashboard.html",

        avg_delay=avg_delay,
        avg_speed=avg_speed,
        avg_co2=avg_co2,
        top_city=top_city,
        peak_period=peak_period,

        cities=cities,
        recommendations=recommendations
        
    )
@app.route(
    "/api/filter",
    methods=["POST"]
)
def filter_dashboard():
    data = request.get_json(silent=True) or {}
    filtered = traffic_observations.copy()

    city = str(data.get("city", "")).strip()
    day = str(data.get("day", "")).strip()
    hour = str(data.get("hour", "")).strip()
    search = str(data.get("search", "")).strip()

    if city:
        filtered = filtered[
            filtered["city"] == city
        ]

    if search:
        search_mask = (
            filtered["city"]
            .fillna("")
            .str.contains(
                search,
                case=False,
                regex=False
            )
            |
            filtered["street"]
            .fillna("")
            .str.contains(
                search,
                case=False,
                regex=False
            )
        )
        filtered = filtered[search_mask]

    if day:
        try:
            day_value = int(day)
        except ValueError:
            return jsonify({
                "error": "Day must be between 0 and 6."
            }), 400

        if day_value not in range(7):
            return jsonify({
                "error": "Day must be between 0 and 6."
            }), 400

        filtered = filtered[
            filtered["day_of_week"] == day_value
        ]

    if hour:
        try:
            hour_value = int(hour)
        except ValueError:
            return jsonify({
                "error": "Hour must be between 0 and 23."
            }), 400

        if hour_value not in range(24):
            return jsonify({
                "error": "Hour must be between 0 and 23."
            }), 400

        filtered = filtered[
            filtered["hour"] == hour_value
        ]

    if filtered.empty:
        return jsonify({
            "has_data": False,
            "record_count": 0,
            "message": "No traffic records match these filters."
        })

    filtered_top_city = (
        filtered.groupby("city")["estimated_co2"]
        .mean()
        .idxmax()
    )

    return jsonify({
        "has_data": True,
        "record_count": int(len(filtered)),
        "avg_delay": round(
            float(filtered["delay"].mean()),
            2
        ),
        "avg_speed": round(
            float(filtered["speedKMH"].mean()),
            2
        ),
        "avg_co2": round(
            float(
                filtered["estimated_co2"].mean()
            ),
            2
        ),
        "top_city": filtered_top_city,
        "peak_period": calculate_peak_period(filtered)
    })

def get_recommendations():

    recommendations = []

    if avg_delay > 120:
        recommendations.append(
            "Consider traffic optimization during peak hours."
        )

    if avg_speed < 30:
        recommendations.append(
            "Investigate low-speed congestion hotspots."
        )

    if avg_co2 > 150:
        recommendations.append(
            "Increase environmental monitoring and congestion mitigation strategies."
        )

    if not recommendations:

        recommendations.append(
            "Traffic conditions appear acceptable."
        )

    return recommendations

@app.route("/prediction")
def prediction():
    return render_template("prediction.html")


@app.route("/analytics")
def analytics():
    return render_template(
        "analytics.html"
    )

@app.route("/api/top-cities")
def top_cities():

    data = (
        traffic_observations.groupby("city")
          ["estimated_co2"]
          .mean()
          .sort_values(
              ascending=False
          )
          .head(10)
    )

    return jsonify({

        "labels":
            data.index.tolist(),

        "values":
            data.values.tolist()

    })
@app.route("/api/top-streets")
def top_streets():

    data = (
        traffic_observations.groupby("street")
          ["delay"]
          .mean()
          .sort_values(
              ascending=False
          )
          .head(10)
    )

    return jsonify({

        "labels":
            data.index.tolist(),

        "values":
            data.values.tolist()

    })
@app.route("/api/congestion")
def congestion():

    data = (
        traffic_observations["level"]
        .value_counts()
        .sort_index()
    )

    return jsonify({

        "labels":
            data.index.astype(
                str
            ).tolist(),

        "values":
            data.values.tolist()

    })
@app.route("/api/heatmap")
def heatmap():
    day_labels = [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
    ]
    hours = list(range(24))

    averages = (
        traffic_observations
          .groupby(["day_of_week", "hour"])["delay"]
          .mean()
    )

    values = []

    for day in range(7):
        row = []

        for hour in hours:
            delay = averages.get((day, hour), 0)
            row.append(round(float(delay), 2))

        values.append(row)

    return jsonify({
        "days": day_labels,
        "hours": hours,
        "values": values,
        "unit": "seconds"
    })

@app.route(
    "/predict",
    methods=["POST"]
)
def predict():

    data = request.get_json() or {}
    feature_names = [
        "length_km",
        "speedKMH",
        "delay",
        "level"
    ]

    try:
        feature_values = {
            name: float(data[name])
            for name in feature_names
        }
    except (KeyError, TypeError, ValueError):
        return jsonify({
            "error": "Enter valid numbers for all prediction fields."
        }), 400

    if not all(
        np.isfinite(value)
        for value in feature_values.values()
    ):
        return jsonify({
            "error": "Prediction values must be finite numbers."
        }), 400

    if feature_values["length_km"] <= 0:
        return jsonify({
            "error": "Road length must be greater than zero."
        }), 400

    if feature_values["speedKMH"] < 0:
        return jsonify({
            "error": "Speed cannot be negative."
        }), 400

    if feature_values["delay"] < 0:
        return jsonify({
            "error": "Delay cannot be negative."
        }), 400

    if feature_values["level"] not in {1, 2, 3, 4}:
        return jsonify({
            "error": "Congestion level must be between 1 and 4."
        }), 400

    features = pd.DataFrame(
        [feature_values],
        columns=feature_names
    )

    prediction = model.predict(
        features
    )[0]

    return jsonify({
        "prediction":
            float(prediction)
    })


if __name__ == "__main__":
    app.run(
        debug=True
    )
