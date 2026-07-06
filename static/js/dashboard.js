// =========================
// CO2 Trend Chart
// =========================

const co2Canvas =
    document.getElementById("co2Chart");

if (co2Canvas) {

    new Chart(co2Canvas, {
        type: "line",

        data: {

            labels: [
                "Mon",
                "Tue",
                "Wed",
                "Thu",
                "Fri",
                "Sat",
                "Sun"
            ],

            datasets: [{
                label:
                    "Estimated CO₂",

                data: [
                    75,
                    90,
                    95,
                    110,
                    120,
                    85,
                    70
                ],

                borderWidth: 3,
                fill: false
            }]
        }
    });
}


// =========================
// Top Cities
// =========================

fetch("/api/top-cities")
.then(response => response.json())
.then(data => {

    const canvas =
        document.getElementById(
            "cityChart"
        );

    if (!canvas) return;

    new Chart(canvas, {

        type: "bar",

        data: {

            labels:
                data.labels,

            datasets: [{
                label:
                    "Estimated CO₂",

                data:
                    data.values
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: "#9bb0bf",
                        maxRotation: 30,
                        minRotation: 15,
                        font: {
                            size: 10
                        }
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color:
                            "rgba(103, 139, 163, 0.14)"
                    }
                }
            }
        }
    });
});


// =========================
// Top Streets
// =========================

fetch("/api/top-streets")
.then(response => response.json())
.then(data => {

    const canvas =
        document.getElementById(
            "streetChart"
        );

    if (!canvas) return;

    new Chart(canvas, {

        type: "bar",

        data: {

            labels:
                data.labels,

            datasets: [{
                label:
                    "Average Delay",

                data:
                    data.values
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            indexAxis: "y",
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    beginAtZero: true,
                    grid: {
                        color:
                            "rgba(103, 139, 163, 0.14)"
                    }
                },
                y: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        autoSkip: false,
                        color: "#9bb0bf",
                        font: {
                            size: 10
                        }
                    }
                }
            }
        }
    });
});


// =========================
// Congestion Distribution
// =========================

fetch("/api/congestion")
.then(response => response.json())
.then(data => {

    const canvas =
        document.getElementById(
            "levelChart"
        );

    if (!canvas) return;

    new Chart(canvas, {

        type: "pie",

        data: {

            labels:
                data.labels,

            datasets: [{
                data:
                    data.values
            }]
        }
    });
});

Chart.defaults.color = "#8ca2b5";
Chart.defaults.borderColor = "rgba(103, 139, 163, 0.16)";
Chart.defaults.font.family =
    'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

// =========================
// Congestion Heatmap
// =========================

const heatCanvas =
    document.getElementById("heatChart");

if (heatCanvas) {

    fetch("/api/heatmap")
    .then(response => {

        if (!response.ok) {
            throw new Error(
                "Unable to load heatmap data"
            );
        }

        return response.json();
    })
    .then(data => {

        const context =
            heatCanvas.getContext("2d");

        const tooltip =
            document.getElementById(
                "heatmapTooltip"
            );

        let cells = [];

        const allValues =
            data.values.flat();

        const maximum =
            Math.max(...allValues, 1);

        function heatColor(value) {

            const intensity =
                value / maximum;

            const hue =
                205 - (205 * intensity);

            const lightness =
                24 + (28 * intensity);

            return `hsl(${hue}, 88%, ${lightness}%)`;
        }

        function drawHeatmap() {

            const displayWidth =
                Math.max(
                    heatCanvas.clientWidth,
                    760
                );

            const displayHeight = 360;
            const pixelRatio =
                window.devicePixelRatio || 1;

            heatCanvas.width =
                displayWidth * pixelRatio;

            heatCanvas.height =
                displayHeight * pixelRatio;

            context.setTransform(
                pixelRatio,
                0,
                0,
                pixelRatio,
                0,
                0
            );

            context.clearRect(
                0,
                0,
                displayWidth,
                displayHeight
            );

            const left = 82;
            const top = 34;
            const right = 16;
            const bottom = 58;
            const gridWidth =
                displayWidth - left - right;
            const gridHeight =
                displayHeight - top - bottom;
            const cellWidth =
                gridWidth / data.hours.length;
            const cellHeight =
                gridHeight / data.days.length;

            cells = [];

            context.font =
                "12px Arial, sans-serif";

            context.textBaseline = "middle";

            data.days.forEach(
                (day, dayIndex) => {

                    context.fillStyle =
                        "#8ca2b5";

                    context.textAlign =
                        "right";

                    context.fillText(
                        day.slice(0, 3),
                        left - 10,
                        top +
                        dayIndex * cellHeight +
                        cellHeight / 2
                    );

                    data.hours.forEach(
                        (hour, hourIndex) => {

                            const value =
                                data.values[
                                    dayIndex
                                ][hourIndex];

                            const x =
                                left +
                                hourIndex *
                                cellWidth;

                            const y =
                                top +
                                dayIndex *
                                cellHeight;

                            context.fillStyle =
                                heatColor(value);

                            context.fillRect(
                                x + 1,
                                y + 1,
                                cellWidth - 2,
                                cellHeight - 2
                            );

                            cells.push({
                                x,
                                y,
                                width: cellWidth,
                                height: cellHeight,
                                day,
                                hour,
                                value
                            });
                        }
                    );
                }
            );

            context.fillStyle = "#8ca2b5";
            context.textAlign = "center";

            data.hours.forEach(
                (hour, hourIndex) => {

                    if (hourIndex % 2 !== 0) {
                        return;
                    }

                    context.fillText(
                        `${hour}:00`,
                        left +
                        hourIndex * cellWidth +
                        cellWidth / 2,
                        top + gridHeight + 18
                    );
                }
            );

            context.fillText(
                "Hour of day",
                left + gridWidth / 2,
                displayHeight - 10
            );

            const legendWidth = 150;
            const legendX =
                displayWidth -
                legendWidth -
                right;

            const gradient =
                context.createLinearGradient(
                    legendX,
                    0,
                    legendX + legendWidth,
                    0
                );

            gradient.addColorStop(
                0,
                heatColor(0)
            );

            gradient.addColorStop(
                1,
                heatColor(maximum)
            );

            context.fillStyle = gradient;

            context.fillRect(
                legendX,
                8,
                legendWidth,
                10
            );

            context.fillStyle = "#8ca2b5";
            context.textAlign = "right";
            context.fillText(
                `0–${maximum.toFixed(0)} sec`,
                legendX - 8,
                13
            );
        }

        heatCanvas.addEventListener(
            "mousemove",
            event => {

                const bounds =
                    heatCanvas
                    .getBoundingClientRect();

                const x =
                    event.clientX -
                    bounds.left;

                const y =
                    event.clientY -
                    bounds.top;

                const cell =
                    cells.find(item =>
                        x >= item.x &&
                        x <= item.x + item.width &&
                        y >= item.y &&
                        y <= item.y + item.height
                    );

                if (!cell || !tooltip) {
                    if (tooltip) {
                        tooltip.hidden = true;
                    }
                    return;
                }

                tooltip.innerHTML =
                    `<strong>${cell.day}, ` +
                    `${cell.hour}:00</strong><br>` +
                    `Average delay: ` +
                    `${cell.value.toFixed(1)} sec`;

                tooltip.style.left = `${x}px`;
                tooltip.style.top = `${y}px`;
                tooltip.hidden = false;
            }
        );

        heatCanvas.addEventListener(
            "mouseleave",
            () => {
                if (tooltip) {
                    tooltip.hidden = true;
                }
            }
        );

        drawHeatmap();

        window.addEventListener(
            "resize",
            drawHeatmap
        );
    })
    .catch(error => {

        const context =
            heatCanvas.getContext("2d");

        context.fillStyle = "#ef4444";
        context.font = "16px Arial";
        context.fillText(
            error.message,
            20,
            40
        );
    });
}


// =========================
// Filter Button
// =========================

const filterBtn =
    document.getElementById(
        "applyBtn"
    );

const dashboardSearch =
    document.getElementById(
        "dashboardSearch"
    );

const filterMessage =
    document.getElementById(
        "filterMessage"
    );

if (filterBtn) {

    async function applyDashboardFilters() {
        const city =
            document.getElementById(
                "cityFilter"
            ).value;

        const day =
            document.getElementById(
                "dayFilter"
            ).value;

        const hour =
            document.getElementById(
                "hourFilter"
            ).value;

        const search =
            dashboardSearch
                ? dashboardSearch.value.trim()
                : "";

        filterBtn.disabled = true;
        filterBtn.textContent = "Applying...";

        if (filterMessage) {
            filterMessage.textContent = "";
            filterMessage.classList.remove(
                "error"
            );
        }

        try {
            const response = await fetch(
                "/api/filter",
                {
                    method: "POST",
                    headers: {
                        "Content-Type":
                            "application/json"
                    },
                    body: JSON.stringify({
                        city,
                        day,
                        hour,
                        search
                    })
                }
            );

            const data =
                await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error ||
                    "Unable to apply filters."
                );
            }

            if (!data.has_data) {
                if (filterMessage) {
                    filterMessage.textContent =
                        data.message;
                    filterMessage.classList.add(
                        "error"
                    );
                }
                return;
            }

            document.getElementById(
                "avgDelay"
            ).textContent =
                `${data.avg_delay} sec`;

            document.getElementById(
                "avgSpeed"
            ).textContent =
                `${data.avg_speed} km/h`;

            document.getElementById(
                "avgCO2"
            ).textContent =
                data.avg_co2;

            document.getElementById(
                "topCity"
            ).textContent =
                data.top_city;

            document.getElementById(
                "peakPeriod"
            ).textContent =
                data.peak_period;

            if (filterMessage) {
                filterMessage.textContent =
                    `${data.record_count.toLocaleString()} ` +
                    "matching traffic records.";
            }
        } catch (error) {
            console.error(
                "Dashboard filtering failed:",
                error
            );

            if (filterMessage) {
                filterMessage.textContent =
                    error.message;
                filterMessage.classList.add(
                    "error"
                );
            }
        } finally {
            filterBtn.disabled = false;
            filterBtn.textContent =
                "Apply Filters";
        }
    }

    filterBtn.addEventListener(
        "click",
        applyDashboardFilters
    );

    if (dashboardSearch) {
        dashboardSearch.addEventListener(
            "keydown",
            event => {
                if (event.key === "Enter") {
                    event.preventDefault();
                    applyDashboardFilters();
                }
            }
        );
    }
}


// =========================
// Clock
// =========================

function updateClock() {

    const clock =
        document.getElementById(
            "clock"
        );

    if (!clock)
        return;

    clock.innerHTML =
        new Date()
        .toLocaleString();
}

updateClock();

setInterval(
    updateClock,
    1000
);


// =========================
// Last Updated
// =========================

const lastUpdated =
    document.getElementById(
        "lastUpdated"
    );

if (lastUpdated) {

    lastUpdated.innerHTML =
        new Date()
        .toLocaleString();
}


// =========================
// Auto Refresh
// =========================

setInterval(
    function () {

        location.reload();

    },
    300000
);
