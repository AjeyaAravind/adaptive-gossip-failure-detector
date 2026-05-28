def calculate_adaptive_timeout(node):

    base_timeout = 5

    latency_factor = (
        node.latency / 100
    )

    packet_loss_factor = (
        node.packet_loss * 5
    )

    adaptive_timeout = (
        base_timeout
        + latency_factor
        + packet_loss_factor
    )

    return adaptive_timeout