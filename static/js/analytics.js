const analyticsColors = {
    blue: "#2563eb",
    green: "#22c55e",
    yellow: "#f59e0b",
    orange: "#f97316",
    red: "#ef4444",
    purple: "#8b5cf6"
};

async function getAnalyticsData(url) {
    const response = await fetch(url);

    if (!response.ok) {
        throw new Error(
            `Request failed: ${response.status}`
        );
    }

    return response.json();
}

function displayChartError(canvasId, message) {
    const canvas =
        document.getElementById(canvasId);

    if (!canvas) {
        return;
    }

    const context = canvas.getContext("2d");
    context.fillStyle = "#dc2626";
    context.font = "15px Arial, sans-serif";
    context.textAlign = "center";
    context.fillText(
        message,
        canvas.width / 2,
        40
    );
}

function renderBarChart(
    canvasId,
    data,
    label,
    color,
    axisTitle
) {
    const canvas =
        document.getElementById(canvasId);

    if (!canvas) {
        return;
    }

    new Chart(canvas, {
        type: "bar",
        data: {
            labels: data.labels,
            datasets: [{
                label,
                data: data.values,
                backgroundColor: color,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label(context) {
                            return (
                                `${label}: ` +
                                Number(
                                    context.raw
                                ).toFixed(2)
                            );
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        maxRotation: 45
                    }
                },
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: axisTitle
                    }
                }
            }
        }
    });
}

async function renderCityChart() {
    try {
        const data =
            await getAnalyticsData(
                "/api/top-cities"
            );

        renderBarChart(
            "cityChart",
            data,
            "Average estimated CO₂",
            analyticsColors.green,
            "Estimated CO₂ (model units)"
        );
    } catch (error) {
        console.error(error);
        displayChartError(
            "cityChart",
            "Unable to load city data"
        );
    }
}

async function renderStreetChart() {
    try {
        const data =
            await getAnalyticsData(
                "/api/top-streets"
            );

        renderBarChart(
            "streetChart",
            data,
            "Average delay",
            analyticsColors.orange,
            "Delay (seconds)"
        );
    } catch (error) {
        console.error(error);
        displayChartError(
            "streetChart",
            "Unable to load street data"
        );
    }
}

async function renderCongestionChart() {
    try {
        const data =
            await getAnalyticsData(
                "/api/congestion"
            );

        const canvas =
            document.getElementById(
                "levelChart"
            );

        if (!canvas) {
            return;
        }

        const colors = [
            analyticsColors.green,
            analyticsColors.yellow,
            analyticsColors.orange,
            analyticsColors.red,
            analyticsColors.purple
        ];

        const levelNames = {
            "1": "Low",
            "2": "Moderate",
            "3": "Heavy",
            "4": "Severe"
        };

        const total = data.values.reduce(
            (sum, value) => sum + Number(value),
            0
        );

        const centerTextPlugin = {
            id: "congestionCenterText",
            afterDraw(chart) {
                const {ctx, chartArea} = chart;

                if (!chartArea) {
                    return;
                }

                const x =
                    (chartArea.left + chartArea.right) / 2;
                const y =
                    (chartArea.top + chartArea.bottom) / 2;

                ctx.save();
                ctx.textAlign = "center";
                ctx.textBaseline = "middle";
                ctx.fillStyle = "#f2f7fb";
                ctx.font =
                    "700 23px Inter, sans-serif";
                ctx.fillText(
                    total.toLocaleString(),
                    x,
                    y - 7
                );
                ctx.fillStyle = "#8ca2b5";
                ctx.font =
                    "11px Inter, sans-serif";
                ctx.fillText(
                    "records",
                    x,
                    y + 17
                );
                ctx.restore();
            }
        };

        new Chart(canvas, {
            type: "doughnut",
            data: {
                labels:
                    data.labels.map(
                        level =>
                            levelNames[level] ||
                            `Level ${level}`
                    ),
                datasets: [{
                    data: data.values,
                    backgroundColor: colors,
                    borderColor: "#0b1a29",
                    borderWidth: 4,
                    hoverOffset: 5
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "70%",
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label(context) {
                                const value =
                                    Number(context.raw);

                                const percentage =
                                    total
                                        ? (
                                            value /
                                            total *
                                            100
                                        ).toFixed(1)
                                        : "0.0";

                                return (
                                    `${context.label}: ` +
                                    `${value.toLocaleString()} ` +
                                    `(${percentage}%)`
                                );
                            }
                        }
                    }
                }
            },
            plugins: [centerTextPlugin]
        });

        const legend =
            document.getElementById(
                "congestionLegend"
            );

        if (legend) {
            legend.innerHTML = data.labels.map(
                (level, index) => {
                    const value =
                        Number(data.values[index]);
                    const percentage = total
                        ? (value / total * 100).toFixed(1)
                        : "0.0";
                    const name =
                        levelNames[level] ||
                        `Level ${level}`;

                    return `
                        <div class="congestion-item">
                            <div class="congestion-item-header">
                                <span
                                    class="congestion-swatch"
                                    style="background:${colors[index]}">
                                </span>
                                <strong>
                                    Level ${level} · ${name}
                                </strong>
                            </div>
                            <div class="congestion-item-value">
                                ${percentage}%
                            </div>
                            <small>
                                ${value.toLocaleString()} records
                            </small>
                        </div>
                    `;
                }
            ).join("");
        }
    } catch (error) {
        console.error(error);
        displayChartError(
            "levelChart",
            "Unable to load congestion data"
        );
    }
}

function initializeAnalytics() {
    if (typeof Chart === "undefined") {
        [
            "cityChart",
            "streetChart",
            "levelChart"
        ].forEach(canvasId => {
            displayChartError(
                canvasId,
                "Chart.js failed to load"
            );
        });
        return;
    }

    renderCityChart();
    renderStreetChart();
    renderCongestionChart();
}

initializeAnalytics();
