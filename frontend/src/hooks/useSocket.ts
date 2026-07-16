import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useDispatch } from 'react-redux';
import { addMessage, updateMessageStatus } from '@/store/slices/messageSlice';
import { updateUserStatus } from '@/store/slices/userSlice';
import { addNotification } from '@/store/slices/notificationSlice';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';

export function useSocket() {
  const dispatch = useDispatch();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return;

    const newSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      autoConnect: false,
    });

    newSocket.on('connect', () => {
      setIsConnected(true);
      console.log('Socket connected');
    });

    newSocket.on('disconnect', () => {
      setIsConnected(false);
      console.log('Socket disconnected');
    });

    newSocket.on('message:received', (message) => {
      dispatch(addMessage(message));
    });

    newSocket.on('message:delivered', (data) => {
      dispatch(updateMessageStatus({ messageId: data.messageId, status: 'delivered' }));
    });

    newSocket.on('message:read', (data) => {
      dispatch(updateMessageStatus({ messageId: data.messageId, status: 'read' }));
    });

    newSocket.on('user:online', (data) => {
      dispatch(updateUserStatus({ userId: data.userId, status: 'online' }));
    });

    newSocket.on('user:offline', (data) => {
      dispatch(updateUserStatus({ userId: data.userId, status: 'offline' }));
    });

    newSocket.on('user:typing', (data) => {
      dispatch(updateUserStatus({ userId: data.userId, isTyping: data.isTyping }));
    });

    newSocket.on('notification:new', (notification) => {
      dispatch(addNotification(notification));
    });

    socketRef.current = newSocket;
    setSocket(newSocket);

    // Connect if token exists
    if (token) {
      newSocket.connect();
    }

    return () => {
      newSocket.disconnect();
      newSocket.removeAllListeners();
    };
  }, [dispatch]);

  const connect = () => {
    if (socketRef.current && !socketRef.current.connected) {
      socketRef.current.connect();
    }
  };

  const disconnect = () => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.disconnect();
    }
  };

  const emit = (event: string, data: any) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit(event, data);
    } else {
      console.warn('Socket not connected, event not sent:', event);
    }
  };

  return { socket: socketRef.current, isConnected, connect, disconnect, emit };
}