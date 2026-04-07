import React, { useState } from "react";

type RoomMenuProps = {
  onCreateRoom: (username: string, characterId: number) => void;
  onJoinRoom: (username: string, roomId: string, characterId: number) => void;
  errorMessage?: string;
  statusMessage?: string;
  isConnected?: boolean;
};

const RoomMenu: React.FC<RoomMenuProps> = ({
  onCreateRoom,
  onJoinRoom,
  errorMessage,
  statusMessage,
  isConnected = false,
}) => {
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");
  const [characterId, setCharacterId] = useState(1);
  const [mode, setMode] = useState<"create" | "join">("create");

  const canSubmit =
    isConnected &&
    username.trim().length > 0 &&
    (mode === "create" || roomId.trim().length > 0);

  const handleSubmit = () => {
    if (!canSubmit) return;

    if (mode === "create") {
      onCreateRoom(username, characterId);
      return;
    }

    onJoinRoom(username, roomId, characterId);
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        height: "100vh",
        background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      }}
    >
      <div
        style={{
          background: "white",
          padding: 40,
          borderRadius: 10,
          textAlign: "center",
          width: 360,
        }}
      >
        <h1>Arena Educativa</h1>
        <p>Demuestra tu conocimiento y vence a tus oponentes.</p>
        <p style={{ marginBottom: 12, color: isConnected ? "#2e7d32" : "#c62828" }}>
          {isConnected ? "Servidor conectado" : "Conectando con el servidor..."}
        </p>

        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <button
            onClick={() => setMode("create")}
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 6,
              border: "none",
              cursor: "pointer",
              background: mode === "create" ? "#4CAF50" : "#ddd",
              color: mode === "create" ? "white" : "#222",
            }}
          >
            Crear sala
          </button>
          <button
            onClick={() => setMode("join")}
            style={{
              flex: 1,
              padding: "10px 12px",
              borderRadius: 6,
              border: "none",
              cursor: "pointer",
              background: mode === "join" ? "#4CAF50" : "#ddd",
              color: mode === "join" ? "white" : "#222",
            }}
          >
            Unirse a sala
          </button>
        </div>

        <input
          type="text"
          placeholder="Nombre de jugador"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{ padding: 10, width: "100%", marginBottom: 10, boxSizing: "border-box" }}
        />

        <select
          value={characterId}
          onChange={(e) => setCharacterId(Number(e.target.value))}
          style={{ padding: 10, width: "100%", marginBottom: 10, boxSizing: "border-box" }}
        >
          <option value={1}>2D Mago</option>
          <option value={2}>2D Arquera</option>
          <option value={3}>2D Guerrero</option>
          <option value={4}>2D Ninja</option>
          <option value={5}>2D Robot</option>
        </select>

        {mode === "join" && (
          <input
            type="text"
            placeholder="Codigo de sala"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
            style={{ padding: 10, width: "100%", marginBottom: 10, boxSizing: "border-box" }}
          />
        )}

        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          style={{
            padding: "10px 20px",
            background: canSubmit ? "#4CAF50" : "#aaa",
            color: "white",
            border: "none",
            borderRadius: 5,
            cursor: canSubmit ? "pointer" : "not-allowed",
            width: "100%",
          }}
        >
          {mode === "create" ? "Crear sala" : "Entrar a la sala"}
        </button>

        {statusMessage && <p style={{ marginTop: 12, color: "#2e7d32" }}>{statusMessage}</p>}
        {errorMessage && <p style={{ marginTop: 8, color: "#c62828" }}>{errorMessage}</p>}
      </div>
    </div>
  );
};

export default RoomMenu;
