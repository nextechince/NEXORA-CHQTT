import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import { env } from './env';

export const configureSocket = (server: HTTPServer) => {
  const io = new SocketIOServer(server, {
    cors: {
      origin: env.corsOrigin.split(','),
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  return io;
};