import React, { useEffect, useState } from "react";
import MultiplayerArenaSprites from "./components/MultiplayerArenaSprites";
import RoomMenu from "./components/RoomMenu";
import { io, Socket } from "socket.io-client";

type RoomJoinedPayload = {
  roomId: string;
  playerId?: string;
};

type MessagePayload = {
  message: string;
};

function App() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const [username, setUsername] = useState("");
  const [gameStarted, setGameStarted] = useState(false);
  const [roomId, setRoomId] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const backendUrl =
    import.meta.env.VITE_BACKEND_URL ||
    `${window.location.protocol}//${window.location.hostname}:3001`;

  useEffect(() => {
    const newSocket = io(backendUrl);
    setSocket(newSocket);
    newSocket.on("connect", () => {
      setIsSocketConnected(true);
      setErrorMessage("");
      setStatusMessage("");
      if (newSocket.id) {
        setPlayerId(newSocket.id);
      }
    });

    const onDisconnect = () => {
      setIsSocketConnected(false);
      setStatusMessage("");
      setErrorMessage("Se perdio la conexion con el servidor.");
    };

    const onConnectError = () => {
      setIsSocketConnected(false);
      setStatusMessage("");
      setErrorMessage("No se pudo conectar con el servidor del juego.");
    };

    const onRoomJoined = (data: RoomJoinedPayload) => {
      setRoomId(data.roomId);
      setPlayerId(data.playerId || newSocket.id || "");
      setGameStarted(true);
      setErrorMessage("");
    };

    const onJoinError = (data: MessagePayload) => {
      setErrorMessage(data.message || "No se pudo entrar a la sala.");
      setStatusMessage("");
    };

    const onWaitingMessage = (data: MessagePayload) => {
      setStatusMessage(data.message || "");
    };

    newSocket.on("room-joined", onRoomJoined);
    newSocket.on("join-error", onJoinError);
    newSocket.on("waiting-message", onWaitingMessage);
    newSocket.on("disconnect", onDisconnect);
    newSocket.on("connect_error", onConnectError);

    return () => {
      newSocket.off("connect");
      newSocket.off("room-joined", onRoomJoined);
      newSocket.off("join-error", onJoinError);
      newSocket.off("waiting-message", onWaitingMessage);
      newSocket.off("disconnect", onDisconnect);
      newSocket.off("connect_error", onConnectError);
      newSocket.disconnect();
    };
  }, [backendUrl]);

  const createRoom = (name: string, characterId: number) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    if (!socket || !isSocketConnected) {
      setStatusMessage("");
      setErrorMessage("Todavia no hay conexion con el servidor.");
      return;
    }

    setUsername(cleanName);
    setErrorMessage("");
    setStatusMessage("Creando sala...");
    socket.emit("create-room", { username: cleanName, characterId });
  };

  const joinRoom = (name: string, targetRoomId: string, characterId: number) => {
    const cleanName = name.trim();
    const cleanRoomId = targetRoomId.trim().toUpperCase();
    if (!cleanName || !cleanRoomId) return;
    if (!socket || !isSocketConnected) {
      setStatusMessage("");
      setErrorMessage("Todavia no hay conexion con el servidor.");
      return;
    }

    setUsername(cleanName);
    setErrorMessage("");
    setStatusMessage("Uniendote a la sala...");
    socket.emit("join-room", { username: cleanName, roomId: cleanRoomId, characterId });
  };

  const leaveToMenu = () => {
    setGameStarted(false);
    setRoomId("");
    setPlayerId("");
    setStatusMessage("");
    setErrorMessage("");
  };

  if (!gameStarted) {
    return (
      <RoomMenu
        onCreateRoom={createRoom}
        onJoinRoom={joinRoom}
        errorMessage={errorMessage}
        statusMessage={statusMessage}
        isConnected={isSocketConnected}
      />
    );
  }

  return (
    <MultiplayerArenaSprites
      socket={socket!}
      username={username}
      playerId={playerId}
      roomId={roomId}
      onExitToMenu={leaveToMenu}
    />
  );
}

export default App;
