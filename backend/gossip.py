import random


def perform_gossip(nodes):

    for node in nodes:

        if node.status == "FAILED":
            continue

        peers = random.sample(
            nodes,
            min(2, len(nodes))
        )

        for peer in peers:

            if peer.node_id == node.node_id:
                continue

            if peer.status == "FAILED":
                continue

            message_dropped = (
                random.random()
                < peer.packet_loss
            )

            if not message_dropped:

                peer.heartbeat = max(
                    peer.heartbeat,
                    node.heartbeat
                )