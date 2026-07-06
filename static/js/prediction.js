function predictCO2() {
    const payload = {
        length_km: parseFloat(
            document.getElementById("length_km").value
        ),
        speedKMH: parseFloat(
            document.getElementById("speedKMH").value
        ),
        delay: parseFloat(
            document.getElementById("delay").value
        ),
        level: parseFloat(
            document.getElementById("level").value
        )
    };

    if (
        Object.values(payload)
            .some(value => !Number.isFinite(value))
    ) {
        document.getElementById("predictionResult").textContent =
            "Complete all fields.";
        return;
    }

    fetch("/predict", {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    })
    .then(async response => {
        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.error || "Prediction failed."
            );
        }

        return data;
    })
    .then(data => {
        const prediction = data.prediction.toFixed(2);

        document.getElementById("predictionResult").textContent =
            prediction;
        document.getElementById("gaugeValue").textContent =
            prediction;

        let impact = "Low Environmental Impact";
        let recommendation =
            "Traffic conditions have a relatively low estimated impact.";
        let impactClass = "impact-low";

        if (data.prediction >= 5) {
            impact = "Moderate Environmental Impact";
            recommendation =
                "Monitor traffic flow and consider reducing delay.";
            impactClass = "impact-moderate";
        }

        if (data.prediction >= 15) {
            impact = "High Environmental Impact";
            recommendation =
                "Prioritize congestion reduction and traffic-flow improvements.";
            impactClass = "impact-high";
        }

        const resultCard =
            document.querySelector(".result-card");
        const gaugeCard =
            document.querySelector(".gauge-card");
        const impactLevel =
            document.getElementById("impactLevel");

        [resultCard, gaugeCard].forEach(element => {
            if (!element) {
                return;
            }

            element.classList.remove(
                "impact-low",
                "impact-moderate",
                "impact-high"
            );
            element.classList.add(impactClass);
        });

        impactLevel.className = impactClass;
        impactLevel.textContent = impact;

        document.getElementById("recommendation").textContent =
            recommendation;

        const row = `
            <tr>
                <td>${payload.length_km} km</td>
                <td>${payload.delay} sec</td>
                <td>${payload.speedKMH} km/h</td>
                <td>${prediction}</td>
            </tr>
        `;

        document.getElementById("predictionTable")
            .insertAdjacentHTML("beforeend", row);
    })
    .catch(error => {
        document.getElementById("predictionResult").textContent =
            error.message;
        document.getElementById("gaugeValue").textContent = "--";
    });
}
