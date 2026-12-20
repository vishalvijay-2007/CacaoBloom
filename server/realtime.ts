import type { IncomingMessage, Server as HttpServer } from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { verifyAdminToken } from './security.ts';
import { db } from './store.ts';
import type { AdminRealtimeEvent } from '../src/shared/types.ts';

interface AuthenticatedClient extends WebSocket {
  isAuthenticated?: boolean;
  isAlive?: boolean;
  adminEmail?: string;
}

const clients = new Set<AuthenticatedClient>();
let wss: WebSocketServer | null = null;
let heartbeatTimer: NodeJS.Timeout | null = null;

export function attachAdminRealtime(server: HttpServer): void {
  if (wss) return;

  wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request: IncomingMessage, socket, head) => {
    const urlPath = (request.url || '').split('?')[0];
    if (urlPath !== '/ws/admin') {
      return;
    }
    wss!.handleUpgrade(request, socket, head, (ws) => {
      wss!.emit('connection', ws, request);
    });
  });

  wss.on('connection', (rawSocket: WebSocket) => {
    const ws = rawSocket as AuthenticatedClient;
    ws.isAuthenticated = false;
    ws.isAlive = true;

    // Require owner JWT authentication via the first message frame within 5 seconds.
    const authTimeout = setTimeout(() => {
      if (!ws.isAuthenticated) {
        try {
          ws.close(4401, 'Authentication timeout');
        } catch {
          ws.terminate();
        }
      }
    }, 5000);

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    ws.on('message', async (raw) => {
      let payload: unknown;
      try {
        payload = JSON.parse(String(raw));
      } catch {
        return;
      }

      if (!payload || typeof payload !== 'object') return;
      const msg = payload as { type?: string; token?: string };

      if (!ws.isAuthenticated) {
        if (msg.type !== 'auth' || typeof msg.token !== 'string') {
          ws.close(4401, 'Authentication required');
          return;
        }
        const verified = verifyAdminToken(msg.token.trim());
        if (!verified) {
          ws.close(4401, 'Invalid or expired token');
          return;
        }
        clearTimeout(authTimeout);
        ws.isAuthenticated = true;
        ws.adminEmail = verified.email;
        clients.add(ws);

        try {
          const counts = await db.getNotificationCounts();
          const okEvent: AdminRealtimeEvent = { type: 'auth:ok', counts };
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify(okEvent));
          }
        } catch {
          // Keep socket alive even if initial count query briefly fails
        }
        return;
      }

      if (msg.type === 'ping' && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      clients.delete(ws);
    });

    ws.on('error', () => {
      clearTimeout(authTimeout);
      clients.delete(ws);
    });
  });

  heartbeatTimer = setInterval(() => {
    for (const ws of clients) {
      if (ws.isAlive === false) {
        clients.delete(ws);
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      try {
        ws.ping();
      } catch {
        clients.delete(ws);
        ws.terminate();
      }
    }
  }, 25000);

  server.on('close', () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    clients.clear();
  });
}

export function broadcastAdminEvent(event: AdminRealtimeEvent): void {
  if (clients.size === 0) return;
  const serialized = JSON.stringify(event);
  for (const ws of clients) {
    if (ws.isAuthenticated && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(serialized);
      } catch {
        clients.delete(ws);
      }
    }
  }
}
