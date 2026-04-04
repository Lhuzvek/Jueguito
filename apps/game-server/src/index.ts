import http from "node:http";
import { parse as parseUrl } from "node:url";
import express from "express";
import cors from "cors";
import { WebSocketServer } from "ws";
import pino from "pino";
import { registerHttpRoutes } from "./http/routes.js";
import { attachWebSocketHandlers, rescheduleManaRegenAfterBalancePatch } from "./ws/handler.js";
import { config } from "./config.js";
import { onBalancePatch } from "./runtimeBalance.js";
import { startEffectTick, restartEffectTickFromRuntime } from "./world/statusEffects.js";
import {
  startGroundEffectTick,
  restartGroundEffectTickFromRuntime,
} from "./world/persistentGroundEffects.js";
import { bootstrapPersistentGroundZonesFromMaps } from "./world/mapGroundBootstrap.js";
import { syncOnlinePlayersVitalsAfterBalanceChange } from "./world/vitalsSync.js";
import { ensureAdminAccount, initAuthDb } from "./persistence/authDb.js";

const log = pino({ level: process.env.LOG_LEVEL ?? "info" });
initAuthDb(config.sqlitePath, log.child({ scope: "sqlite" }));
ensureAdminAccount(config.seedAdminUsername, config.seedAdminPassword, log.child({ scope: "auth-seed" }));

onBalancePatch(() => {
  restartEffectTickFromRuntime();
  restartGroundEffectTickFromRuntime();
  rescheduleManaRegenAfterBalancePatch();
  syncOnlinePlayersVitalsAfterBalanceChange(log.child({ scope: "balance" }));
});

const app = express();
if (config.trustProxy) {
  app.set("trust proxy", 1);
}
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
  }),
);
app.use(express.json());
registerHttpRoutes(app, log);

const server = http.createServer(app);

const wss = new WebSocketServer({ noServer: true });

wss.on("connection", (ws) => {
  log.info("ws: cliente conectado a /v0/ws");
  attachWebSocketHandlers(ws, log.child({ scope: "ws" }));
});

server.on("upgrade", (request, socket, head) => {
  const pathname = parseUrl(request.url ?? "").pathname;

  if (pathname === "/v0/ws") {
    wss.handleUpgrade(request, socket, head, (ws) => {
      wss.emit("connection", ws, request);
    });
  } else {
    socket.destroy();
  }
});

bootstrapPersistentGroundZonesFromMaps(log.child({ scope: "map-ground" }));
startEffectTick(log.child({ scope: "effects" }));
startGroundEffectTick(log.child({ scope: "ground" }));

server.listen(config.port, () => {
  log.info(
    {
      port: config.port,
      paths: { health: "/health", ws: "/v0/ws" },
      corsOrigins: config.corsOrigins.length,
    },
    "game-server listo",
  );
});
