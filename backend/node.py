import random
import time


class Node:

    def __init__(self, node_id):

        self.node_id = node_id

        self.heartbeat = 0

        self.last_seen = time.time()

        self.status = "ALIVE"

        self.latency = random.randint(20, 100)

        self.packet_loss = round(
            random.uniform(0, 0.3),
            2
        )

        self.network_delay = random.randint(1, 5)

    def increment_heartbeat(self):

        self.heartbeat += 1

    def update_last_seen(self):

        self.last_seen = time.time()

    def to_dict(self):

        return {
            "id": self.node_id,
            "heartbeat": self.heartbeat,
            "status": self.status,
            "latency": self.latency,
            "packet_loss": self.packet_loss,
            "network_delay": self.network_delay
        }