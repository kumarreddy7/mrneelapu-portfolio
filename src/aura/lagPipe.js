// Wraps a transport and delays messages both ways, as a slow network would.
// Order is kept, because WebSocket messages never overtake each other.
//
// A transport has open({ onMessage, onStatus }), send(bytes) and close().
export function createLagPipe(transport, settings, { now = () => performance.now(), later = setTimeout } = {}) {
  let handlers = null;
  let connection = 0;
  const lastDelivery = { up: 0, down: 0 };

  const delayed = (direction, deliver) => {
    const wait = settings.lag / 2 + (Math.random() * settings.jitter) / 2;
    const time = now();
    if (wait <= 0 && lastDelivery[direction] <= time) {
      deliver();
      return;
    }
    const due = Math.max(time + wait, lastDelivery[direction]);
    lastDelivery[direction] = due;
    const sentOn = connection;
    later(() => {
      if (sentOn === connection) deliver();
    }, due - time);
  };

  return {
    open(next) {
      handlers = next;
      transport.open({
        onMessage: (bytes) => delayed('down', () => handlers?.onMessage(bytes)),
        onStatus: (status) => {
          // Messages still on their way belong to the old connection.
          connection += 1;
          lastDelivery.up = 0;
          lastDelivery.down = 0;
          handlers?.onStatus(status);
        },
      });
    },
    send(bytes) {
      delayed('up', () => transport.send(bytes));
    },
    pause: (paused) => transport.pause?.(paused),
    close() {
      connection += 1;
      handlers = null;
      transport.close();
    },
  };
}
