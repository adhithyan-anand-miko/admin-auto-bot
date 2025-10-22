import { WebSocketServer, WebSocket } from "ws";
import type { IncomingMessage } from "http";

const wss = new WebSocketServer({ noServer: true });
const clients = new Set<WebSocket>();

wss.on("connection", (ws: WebSocket, req: IncomingMessage) => {
  clients.add(ws);
  ws.on("close", () => clients.delete(ws));
});

export function broadcast(event: string, payload: any) {
  const data = JSON.stringify({ event, payload });
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  }
}

export default wss;
