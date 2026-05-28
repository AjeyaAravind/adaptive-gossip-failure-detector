async function loadCluster() {

    const response = await fetch("/cluster");

    const data = await response.json();

    const container = document.getElementById(
        "cluster-container"
    );

    container.innerHTML = "";

    const eventFeed = document.getElementById(
        "event-feed"
    );

    eventFeed.innerHTML = "";

    data.nodes.forEach(node => {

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

    data.events.forEach(event => {

        const div = document.createElement("div");

        div.classList.add("event");

        div.innerText = event;

        eventFeed.appendChild(div);
    });
}


loadCluster();

setInterval(
    loadCluster,
    1000
);