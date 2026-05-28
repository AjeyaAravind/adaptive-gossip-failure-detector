import random
import time

from node import Node
from gossip import perform_gossip
from adaptive import calculate_adaptive_timeout
from logger import EventLogger


class ClusterSimulator:

    def __init__(self):

        self.nodes = []

        self.logger = EventLogger()

        for i in range(5):

            node = Node(i)

            self.nodes.append(node)

    def run_cycle(self):

        perform_gossip(self.nodes)

        for node in self.nodes:

            if node.status == "FAILED":
                continue

            network_wait = (
                node.network_delay
            )

            time.sleep(
                network_wait * 0.1
            )

            packet_drop = (
                random.random()
                < node.packet_loss
            )

            if not packet_drop:

                node.increment_heartbeat()

                node.update_last_seen()

            current_time = time.time()

            elapsed_time = (
                current_time
                - node.last_seen
            )

            adaptive_timeout = (
                calculate_adaptive_timeout(node)
            )

            if elapsed_time > adaptive_timeout:

                if node.status != "SUSPECT":

                    self.logger.log(
                        f"Node {node.node_id} became SUSPECT"
                    )

                node.status = "SUSPECT"

            else:

                if node.status == "SUSPECT":

                    self.logger.log(
                        f"Node {node.node_id} recovered"
                    )

                node.status = "ALIVE"

            if elapsed_time > adaptive_timeout + 3:

                if node.status != "FAILED":

                    self.logger.log(
                        f"Node {node.node_id} FAILED"
                    )

                node.status = "FAILED"

    def fail_random_node(self):

        active_nodes = [

            node for node in self.nodes

            if node.status != "FAILED"
        ]

        if active_nodes:

            failed_node = random.choice(
                active_nodes
            )

            failed_node.status = "FAILED"

            self.logger.log(
                f"Node {failed_node.node_id} manually failed"
            )

    def get_cluster_state(self):

        return {

            "nodes": [

                node.to_dict()

                for node in self.nodes
            ],

            "events": self.logger.get_events()
        }