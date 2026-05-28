from flask import Flask, render_template, jsonify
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

def background_simulation():

    while True:

        simulator.run_cycle()

        time.sleep(1)


if __name__ == "__main__":

    thread = Thread(target=background_simulation)

    thread.daemon = True

    thread.start()

    app.run(debug=True)