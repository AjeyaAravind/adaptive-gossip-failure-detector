let statusChart = null;


async function injectFailure() {

    await fetch("/fail");
}


async function applyStress() {

    const latency = document.getElementById(
        "latency-slider"
    ).value;

    const packetLoss = document.getElementById(
        "packet-slider"
    ).value;

    const delay = document.getElementById(
        "delay-slider"
    ).value;

    await fetch("/stress", {

        method: "POST",

        headers: {

            "Content-Type": "application/json"
        },

        body: JSON.stringify({

            latency: latency,

            packet_loss: packetLoss,

            network_delay: delay
        })
    });
}


async function loadCluster() {

    const response = await fetch("/cluster");

    const data = await response.json();

    const container = document.getElementById(
        "cluster-container"
    );

    const eventFeed = document.getElementById(
        "event-feed"
    );

    container.innerHTML = "";

    eventFeed.innerHTML = "";

    let aliveCount = 0;

    let failedCount = 0;

    let suspectCount = 0;


    data.nodes.forEach(node => {

        if (node.status === "ALIVE") {

            aliveCount++;
        }

        else if (node.status === "FAILED") {

            failedCount++;
        }

        else if (node.status === "SUSPECT") {

            suspectCount++;
        }

        const card = document.createElement("div");

        card.classList.add("node-card");

        card.classList.add(
            node.status.toLowerCase()
        );

        card.innerHTML = `
            <h2>Node ${node.id}</h2>

            <p>Status: ${node.status}</p>

            <p>Heartbeat: ${node.heartbeat}</p>

            <p>Latency: ${node.latency} ms</p>

            <p>Packet Loss: ${node.packet_loss}</p>

            <p>Network Delay: ${node.network_delay}</p>
        `;

        container.appendChild(card);
    });


    document.getElementById(
        "total-nodes"
    ).innerText = data.nodes.length;

    document.getElementById(
        "alive-nodes"
    ).innerText = aliveCount;

    document.getElementById(
        "failed-nodes"
    ).innerText = failedCount;

    document.getElementById(
        "suspect-nodes"
    ).innerText = suspectCount;


    data.events
        .slice()
        .reverse()
        .forEach(event => {

            const div = document.createElement("div");

            div.classList.add("event");

            div.innerText = event;

            eventFeed.appendChild(div);
        });


    updateChart(
        aliveCount,
        failedCount,
        suspectCount
    );
}


function updateChart(
    aliveCount,
    failedCount,
    suspectCount
) {

    const ctx = document.getElementById(
        "statusChart"
    );

    if (statusChart !== null) {

        statusChart.destroy();
    }

    statusChart = new Chart(ctx, {

        type: "doughnut",

        data: {

            labels: [
                "Alive",
                "Failed",
                "Suspect"
            ],

            datasets: [{

                data: [
                    aliveCount,
                    failedCount,
                    suspectCount
                ],

                backgroundColor: [
                    "#22c55e",
                    "#ef4444",
                    "#f59e0b"
                ]
            }]
        },

        options: {

            responsive: true,

            plugins: {

                legend: {

                    labels: {

                        color: "white"
                    }
                }
            }
        }
    });
}


loadCluster();

setInterval(
    loadCluster,
    1000
);


const latencySlider = document.getElementById(
    "latency-slider"
);

const packetSlider = document.getElementById(
    "packet-slider"
);

const delaySlider = document.getElementById(
    "delay-slider"
);


latencySlider.oninput = function() {

    document.getElementById(
        "latency-value"
    ).innerText = this.value;
};


packetSlider.oninput = function() {

    document.getElementById(
        "packet-value"
    ).innerText = this.value;
};


delaySlider.oninput = function() {

    document.getElementById(
        "delay-value"
    ).innerText = this.value;
};