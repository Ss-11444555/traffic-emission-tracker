# Traffic Emission Tracker

Traffic Emission Tracker is a Flask-based data science web application for exploring traffic congestion patterns and estimating traffic-related CO2 emissions from historical traffic observations. The app provides dashboard KPIs, city and street analytics, a Folium emission heatmap, and a prediction form backed by a trained machine learning model.

This repository intentionally excludes the real dataset and trained model files because they contain private project data and large binary artifacts.

## Project Goals

- Analyze traffic congestion behavior by city, street, day, and hour.
- Estimate CO2 emission patterns from traffic features such as delay, speed, road length, and congestion level.
- Provide interactive dashboards for data exploration.
- Serve a trained prediction model through a simple Flask interface.
- Document the project using the data science lifecycle.

## Data Science Lifecycle

### 1. Business Understanding

The project focuses on understanding how traffic congestion contributes to estimated vehicle emissions. The main questions are:

- Which cities or streets show the highest estimated CO2 emissions?
- When do delay and congestion peak?
- How do traffic features such as speed, delay, road length, and congestion level affect estimated emissions?
- How can historical traffic data support practical congestion and environmental monitoring decisions?

### 2. Data Collection

The application expects local traffic datasets under the `data/` directory:

- `data/traffic_emission_final.csv`
- `data/street_locations.csv`

These files are not committed to GitHub because they contain real project data. A user running the app must place the approved local copies in the same paths.

### 3. Data Understanding

The dataset is used to summarize:

- Average traffic delay.
- Average traffic speed.
- Average estimated CO2 emissions.
- Highest-emission city.
- Peak congestion period.
- Emission and delay patterns by city, street, day, and hour.

The application removes repeated jam observations before calculating historical averages so dashboard metrics better represent distinct traffic observations.

### 4. Data Preparation

The app performs runtime preparation steps in `app.py`, including:

- Loading traffic and street location datasets with Pandas.
- Cleaning missing or inconsistent street names.
- Removing duplicate traffic observations using `jam_id` and `pubMillis`.
- Merging street coordinates with historical emission summaries.
- Preparing grouped aggregates for dashboard APIs and map visualization.

### 5. Modeling

The prediction feature uses a trained model stored locally at:

- `model/traffic_emission_model.pkl`

The model predicts estimated CO2 output from:

- Road length in kilometers.
- Speed in km/h.
- Delay in seconds.
- Congestion level.

Model files are excluded from Git because they are large generated artifacts. If model sharing is required, use a controlled storage location such as institutional cloud storage, GitHub Releases, DVC, or another approved artifact store.

### 6. Evaluation

Model evaluation should be performed outside the Flask app during the notebook or training workflow. Recommended evaluation artifacts include:

- Train/test split description.
- Regression metrics such as MAE, RMSE, and R2.
- Feature importance or explainability notes, if available.
- Validation notes about whether predictions are model-estimated emissions rather than sensor-measured emissions.

These results can be added to this README once the finalized training report is approved for sharing.

### 7. Deployment

The current deployment target is a local Flask application. The app serves:

- A dashboard at `/`.
- Analytics at `/analytics`.
- A prediction page at `/prediction`.
- A generated emission map at `/map`.
- JSON APIs for dashboard filtering and charts.

For production deployment, store real data and model files outside Git and load them from a secure server path or approved object storage.

### 8. Monitoring and Maintenance

Recommended ongoing checks:

- Confirm that new data uses the same schema as the training data.
- Retrain the model when traffic patterns or data sources change.
- Track prediction drift against new observed traffic conditions.
- Review dashboard KPIs for unusual spikes or missing data.
- Keep private datasets, reports, and models out of Git history.

## Repository Structure

```text
traffic-emission-tracker/
├── app.py                  # Flask app, APIs, dashboard logic, and prediction route
├── requirements.txt        # Python dependencies
├── templates/              # HTML pages
├── static/                 # CSS, JavaScript, icons, and images
├── data/                   # Local-only real datasets, ignored by Git
├── model/                  # Local-only trained models, ignored by Git
├── maps/                   # Generated map HTML files, ignored by Git
└── charts/                 # Generated chart JSON files, ignored by Git
```

## Setup

Create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

Add the required local artifacts:

```text
data/traffic_emission_final.csv
data/street_locations.csv
model/traffic_emission_model.pkl
```

Run the app:

```powershell
python app.py
```

Open the local Flask URL shown in the terminal, usually:

```text
http://127.0.0.1:5000
```

## Data Privacy

Do not commit:

- Real CSV, Excel, Parquet, or JSON datasets.
- Trained model binaries.
- Generated traffic reports.
- Generated map or chart outputs that expose source data.
- Local environment files or secrets.

The `.gitignore` file is configured to protect these artifacts before the first Git commit.

## Main Dependencies

- Flask
- Pandas
- NumPy
- scikit-learn
- Joblib
- Folium

<img width="997" height="633" alt="Screenshot 2026-06-25 063826" src="https://github.com/user-attachments/assets/c7f97b11-3bdc-44ca-b1db-5d49c3b5b818" />

<img width="1662" height="867" alt="Screenshot 2026-06-25 070146" src="https://github.com/user-attachments/assets/2e53191d-64bf-4ee4-aaa8-3139d5f5a32f" />

## Notes

The CO2 values shown by the application are model-estimated values from traffic records. They should not be interpreted as direct sensor measurements unless the source data and model documentation prove otherwise.
