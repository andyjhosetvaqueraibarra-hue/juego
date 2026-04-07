import React, { useState } from "react";

type LoginProps = {
  onCreateRoom: (username: string) => void;
  onJoinRoom: (username: string, roomId: string) => void;
  errorMessage?: string;
  statusMessage?: string;
};

const Login: React.FC<LoginProps> = ({
  onCreateRoom,
  onJoinRoom,
  errorMessage,
  statusMessage,
}) => {
  const [username, setUsername] = useState("");
  const [roomId, setRoomId] = useState("");
  const [mode, setMode] = useState<"create" | "join">("create");

  const canSubmit = username.trim().length > 0 && (mode === "create" || roomId.trim().length > 0);

  const handleSubmit = () => {
    if (!canSubmit) return;

    if (mode === "create") {
      onCreateRoom(username);
      return;
    }

    onJoinRoom(username, roomId);
  };

  const onStart = onCreateRoom;

  return (
    <div style={{
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      height: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    }}>
      <div style={{
        background: 'white',
        padding: 40,
        borderRadius: 10,
        textAlign: 'center',
      }}>
        <h1>🎮 Arena Educativa 🎮</h1>
        <p>¡Demuestra tu conocimiento y vence a tus oponentes!</p>
        <input
          type="text"
          placeholder="Nombre de jugador"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          style={{ padding: 10, width: 200, margin: 10 }}
        />
        <br />
        <button
          onClick={() => username && onStart(username)}
          style={{
            padding: '10px 20px',
            background: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: 5,
            cursor: 'pointer',
          }}
        >
          ¡Jugar!
        </button>
      </div>
    </div>
  );
};

export default Login;
