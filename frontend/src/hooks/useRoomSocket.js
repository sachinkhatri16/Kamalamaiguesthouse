import { useEffect } from 'react'
import { io } from 'socket.io-client'

export function useRoomSocket(onRoomUpdate) {
  useEffect(() => {
    if (!import.meta.env.VITE_SOCKET_URL) return undefined

    const socket = io(import.meta.env.VITE_SOCKET_URL, { transports: ['websocket'] })
    socket.on('room:occupied', onRoomUpdate)
    socket.on('room:available', onRoomUpdate)

    return () => socket.disconnect()
  }, [onRoomUpdate])
}
