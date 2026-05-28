from flask import Flask, render_template, jsonify, request
import time
from threading import Thread

from simulator import ClusterSimulator

app = Flask(
    __name__,
    template_folder="../frontend/templates",
    static_folder="../frontend/static"
)

simulator = ClusterSimulator()


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/cluster")
def cluster():

    return jsonify(
        simulator.get_cluster_state()
    )

@app.route("/fail")
def fail_node():

    simulator.fail_random_node()

    return {
        "message": "Random node failed"
    }
@app.route("/stress", methods=["POST"])
def stress():

    data = request.json

    latency = int(
        data.get("latency", 50)
    )

    packet_loss = float(
        data.get("packet_loss", 0.1)
    )

    network_delay = int(
        data.get("network_delay", 2)
    )

    for node in simulator.nodes:

        node.latency = latency

        node.packet_loss = packet_loss

        node.network_delay = network_delay

    return {
        "message": "Network stress updated"
    }

def background_simulation():

    while True:

        simulator.run_cycle()

        time.sleep(1)


if __name__ == "__main__":

    thread = Thread(target=background_simulation)

    thread.daemon = True

    thread.start()

    app.run(debug=True)