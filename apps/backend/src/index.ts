import "dotenv/config";
import app from "./app.js";
import { initSocket } from "./services/websocket.js";
import prisma from "./services/database.js";

const PORT = process.env.PORT ?? 4000;

const server = app.listen(PORT, () => {
  console.log(`Teacher Assistant API listening on http://localhost:${PORT}`);
});

initSocket(server);

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  server.close();
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  server.close();
});

export default app;
