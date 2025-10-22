const WS_URL = import.meta.env.VITE_WS_URL || (import.meta.env.MODE === "development"
  ? "ws://localhost:5050/ws"
  : "wss://your-production-server.com/ws");

let socket: WebSocket | null = null;
const listeners: ((data: any) => void)[] = [];

export function connectWebSocket() {
  if (socket && socket.readyState === WebSocket.OPEN) return;

  socket = new WebSocket(WS_URL);

  socket.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      listeners.forEach((cb) => cb(data));
    } catch (e) {
      // Ignore malformed messages
    }
  };

  socket.onclose = () => {
    // Optionally: try to reconnect after a delay
    setTimeout(connectWebSocket, 2000);
  };
}

export function onWebSocketMessage(cb: (data: any) => void) {
  listeners.push(cb);
}

export function sendWebSocketMessage(event: string, payload: any) {
  if (socket && socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ event, payload }));
  }
}
