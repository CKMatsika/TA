import { Server as HttpServer } from "http";
import { Server, Socket } from "socket.io";

let io: Server | null = null;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: { origin: "*", methods: ["GET", "POST"] },
    path: "/ws",
  });

  io.on("connection", (socket: Socket) => {
    console.log(`[WS] Client connected: ${socket.id}`);

    socket.on("join:job", (jobId: string) => {
      socket.join(`job:${jobId}`);
      console.log(`[WS] ${socket.id} joined job:${jobId}`);
    });

    socket.on("leave:job", (jobId: string) => {
      socket.leave(`job:${jobId}`);
    });

    socket.on("join:notebook", (notebookId: string) => {
      socket.join(`notebook:${notebookId}`);
    });

    socket.on("disconnect", () => {
      console.log(`[WS] Client disconnected: ${socket.id}`);
    });
  });

  return io;
}

export function getIO(): Server {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
}

export function emitJobProgress(jobId: string, data: {
  jobId: string;
  status: string;
  progress: number;
  stage?: string;
  error?: string;
  result?: unknown;
}) {
  if (!io) return;
  io.to(`job:${jobId}`).emit("job:progress", data);
}

export function emitJobComplete(jobId: string, data: {
  jobId: string;
  status: string;
  result?: unknown;
}) {
  if (!io) return;
  io.to(`job:${jobId}`).emit("job:complete", data);
}

export function emitJobError(jobId: string, data: {
  jobId: string;
  error: string;
}) {
  if (!io) return;
  io.to(`job:${jobId}`).emit("job:error", data);
}

export function emitNotebookUpdate(notebookId: string, event: string, data: unknown) {
  if (!io) return;
  io.to(`notebook:${notebookId}`).emit(`notebook:${event}`, data);
}
