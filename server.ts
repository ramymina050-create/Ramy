import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const isProd = process.env.NODE_ENV === 'production';

interface PlayerProfile {
  clientId: string;
  name: string;
  clubId: string;
  clubName: string;
  ovr: number;
  stars: number;
  rankLabel: string;
  onlinePoints: number;
}

interface ClientConn {
  ws: WebSocket;
  clientId: string;
  profile: PlayerProfile | null;
  roomId: string | null;
  side: 'home' | 'away' | null;
}

interface MatchRoom {
  id: string;
  homeId: string;
  awayId: string;
  homeScore: number;
  awayScore: number;
  createdAt: number;
  disconnectTimers: Map<string, ReturnType<typeof setTimeout>>;
}

const clients = new Map<string, ClientConn>();
const queue: string[] = [];
const rooms = new Map<string, MatchRoom>();

function safeSend(ws: WebSocket | undefined, payload: unknown) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastPresence() {
  const msg = {
    type: 'presence',
    onlineCount: clients.size,
    queuedCount: queue.length,
    activeRooms: rooms.size,
  };
  for (const c of clients.values()) {
    safeSend(c.ws, msg);
  }
}

function removeFromQueue(clientId: string) {
  const idx = queue.indexOf(clientId);
  if (idx !== -1) queue.splice(idx, 1);
}

function tryMatchmake() {
  if (queue.length < 2) return;

  // Pair the first waiting player with the closest OVR/stars opponent currently in queue
  const firstId = queue[0];
  const first = clients.get(firstId);
  if (!first || !first.profile || first.ws.readyState !== WebSocket.OPEN) {
    queue.shift();
    tryMatchmake();
    return;
  }

  let bestIdx = -1;
  let bestDiff = Infinity;
  for (let i = 1; i < queue.length; i++) {
    const candidate = clients.get(queue[i]);
    if (!candidate || !candidate.profile || candidate.ws.readyState !== WebSocket.OPEN) {
      continue;
    }
    const diff = Math.abs(candidate.profile.ovr - first.profile.ovr);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }

  if (bestIdx === -1) return;
  const secondId = queue[bestIdx];
  const second = clients.get(secondId);
  if (!second || !second.profile) return;

  removeFromQueue(firstId);
  removeFromQueue(secondId);

  const roomId = `room_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const room: MatchRoom = {
    id: roomId,
    homeId: firstId,
    awayId: secondId,
    homeScore: 0,
    awayScore: 0,
    createdAt: Date.now(),
    disconnectTimers: new Map(),
  };
  rooms.set(roomId, room);

  first.roomId = roomId;
  first.side = 'home';
  second.roomId = roomId;
  second.side = 'away';

  safeSend(first.ws, {
    type: 'match_found',
    roomId,
    side: 'home',
    opponent: second.profile,
    countdownSeconds: 5,
  });
  safeSend(second.ws, {
    type: 'match_found',
    roomId,
    side: 'away',
    opponent: first.profile,
    countdownSeconds: 5,
  });

  broadcastPresence();
}

function getOpponentConn(room: MatchRoom, senderId: string): ClientConn | undefined {
  const oppId = room.homeId === senderId ? room.awayId : room.homeId;
  return clients.get(oppId);
}

function cleanupRoom(roomId: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  for (const t of room.disconnectTimers.values()) clearTimeout(t);
  room.disconnectTimers.clear();
  const h = clients.get(room.homeId);
  const a = clients.get(room.awayId);
  if (h && h.roomId === roomId) {
    h.roomId = null;
    h.side = null;
  }
  if (a && a.roomId === roomId) {
    a.roomId = null;
    a.side = null;
  }
  rooms.delete(roomId);
  broadcastPresence();
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/online-status', (_req, res) => {
    res.json({
      onlineCount: clients.size,
      queuedCount: queue.length,
      activeRooms: rooms.size,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const clientId = `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const conn: ClientConn = {
      ws,
      clientId,
      profile: null,
      roomId: null,
      side: null,
    };
    clients.set(clientId, conn);

    safeSend(ws, {
      type: 'welcome',
      clientId,
      onlineCount: clients.size,
      queuedCount: queue.length,
    });
    broadcastPresence();

    ws.on('message', (raw) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(data.type ?? '');

      if (type === 'join_queue') {
        const rawProfile = data.profile as Partial<PlayerProfile> | undefined;
        conn.profile = {
          clientId,
          name: String(rawProfile?.name ?? 'لاعب مصري').slice(0, 24),
          clubId: String(rawProfile?.clubId ?? 'club_ahly').slice(0, 32),
          clubName: String(rawProfile?.clubName ?? 'النادي الأهلي').slice(0, 32),
          ovr: Math.max(40, Math.min(99, Number(rawProfile?.ovr ?? 65))),
          stars: Math.max(1, Math.min(5, Number(rawProfile?.stars ?? 2))),
          rankLabel: String(rawProfile?.rankLabel ?? 'برونزي').slice(0, 18),
          onlinePoints: Math.max(0, Number(rawProfile?.onlinePoints ?? 0)),
        };

        if (!queue.includes(clientId)) {
          queue.push(clientId);
        }
        safeSend(ws, {
          type: 'queue_joined',
          onlineCount: clients.size,
          queuedCount: queue.length,
        });
        broadcastPresence();
        tryMatchmake();
        return;
      }

      if (type === 'cancel_queue') {
        removeFromQueue(clientId);
        safeSend(ws, {
          type: 'queue_cancelled',
          onlineCount: clients.size,
          queuedCount: queue.length,
        });
        broadcastPresence();
        return;
      }

      if (type === 'player_input' || type === 'ball_sync') {
        if (!conn.roomId) return;
        const room = rooms.get(conn.roomId);
        if (!room) return;
        const opp = getOpponentConn(room, clientId);
        safeSend(opp?.ws, {
          type,
          fromSide: conn.side,
          payload: data.payload,
          ts: Date.now(),
        });
        return;
      }

      if (type === 'goal_scored') {
        if (!conn.roomId) return;
        const room = rooms.get(conn.roomId);
        if (!room) return;
        const scorerSide = data.side === 'away' ? 'away' : 'home';
        if (scorerSide === 'home') room.homeScore += 1;
        else room.awayScore += 1;
        const payload = {
          type: 'score_update',
          homeScore: room.homeScore,
          awayScore: room.awayScore,
          scorerSide,
        };
        safeSend(clients.get(room.homeId)?.ws, payload);
        safeSend(clients.get(room.awayId)?.ws, payload);
        return;
      }

      if (type === 'leave_room') {
        if (!conn.roomId) return;
        const room = rooms.get(conn.roomId);
        if (!room) return;
        const opp = getOpponentConn(room, clientId);
        safeSend(opp?.ws, {
          type: 'opponent_forfeit',
          result: 'win',
          score: '3-0',
          reason: 'انسحب الخصم من المباراة',
        });
        cleanupRoom(room.id);
        return;
      }

      if (type === 'ping') {
        safeSend(ws, { type: 'pong', ts: Date.now() });
      }
    });

    ws.on('close', () => {
      removeFromQueue(clientId);
      const roomId = conn.roomId;
      clients.delete(clientId);

      if (roomId) {
        const room = rooms.get(roomId);
        if (room) {
          const opp = getOpponentConn(room, clientId);
          safeSend(opp?.ws, {
            type: 'opponent_disconnected',
            waitSeconds: 10,
          });
          // 10-second reconnect grace timer before awarding 3-0 forfeit win
          const timer = setTimeout(() => {
            const currentRoom = rooms.get(roomId);
            if (!currentRoom) return;
            const currentOpp = getOpponentConn(currentRoom, clientId);
            safeSend(currentOpp?.ws, {
              type: 'opponent_forfeit',
              result: 'win',
              score: '3-0',
              reason: 'انقطع اتصال الخصم — فوز اعتباري 3-0',
            });
            cleanupRoom(roomId);
          }, 10000);
          room.disconnectTimers.set(clientId, timer);
        }
      }

      broadcastPresence();
    });
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT} (WebSocket /ws ready)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
