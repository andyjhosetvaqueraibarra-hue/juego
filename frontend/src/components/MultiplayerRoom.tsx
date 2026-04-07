import React, { useEffect, useMemo, useState } from "react";

type PlayerInfo = {
  id: string;
  username: string;
  health: number;
  damageDealt: number;
  correctAnswers: number;
};

type Props = {
  socket: any;
  username: string;
  roomId: string;
  onExitToMenu: () => void;
};

const MultiplayerRoom: React.FC<Props> = ({ socket, username, roomId, onExitToMenu }) => {
  const [players, setPlayers] = useState<PlayerInfo[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [level, setLevel] = useState(1);
  const [round, setRound] = useState(0);
  const [canAnswer, setCanAnswer] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Esperando eventos de la sala...");
  const [answerMessage, setAnswerMessage] = useState("");
  const [hint, setHint] = useState("");
  const [logs, setLogs] = useState<string[]>([]);

  const myPlayer = useMemo(
    () => players.find((p) => p.username === username),
    [players, username]
  );
  const enemyPlayer = useMemo(
    () => players.find((p) => p.username !== username),
    [players, username]
  );

  useEffect(() => {
    const onPlayersUpdate = (data: PlayerInfo[]) => setPlayers(data ?? []);
    const onWaiting = (data: { message: string }) => setStatusMessage(data?.message ?? "");
    const onCombatStart = (data: { message: string; level: number }) => {
      setStatusMessage(data?.message ?? "Combate iniciado");
      if (data?.level) setLevel(data.level);
    };
    const onRoundStart = (data: { question: string; round: number; level: number; timeLimit: number }) => {
      setQuestion(data?.question ?? "");
      setRound(data?.round ?? 0);
      setLevel(data?.level ?? level);
      setTimeLeft(data?.timeLimit ?? 0);
      setCanAnswer(true);
      setAnswer("");
      setHint("");
      setAnswerMessage("");
      setStatusMessage("Responde la adivinanza y dispara.");
    };
    const onAnswerResult = (data: { message: string }) => {
      setAnswerMessage(data?.message ?? "");
      setCanAnswer(false);
    };
    const onAnswerTimeout = (data: { message: string }) => {
      setAnswerMessage(data?.message ?? "Se acabó el tiempo.");
      setCanAnswer(false);
    };
    const onCombatResult = (data: { message: string }) => setStatusMessage(data?.message ?? "");
    const onBattleLog = (data: { message: string }) => {
      setLogs((prev) => [...prev.slice(-11), data?.message ?? ""]);
    };
    const onLevelUp = (data: { level: number; message: string }) => {
      if (data?.level) setLevel(data.level);
      setStatusMessage(data?.message ?? "Subiste de nivel");
    };
    const onHint = (data: { hint: string }) => setHint(data?.hint ?? "");
    const onGameEnd = (data: { message: string }) => {
      setStatusMessage(data?.message ?? "Partida terminada");
      setCanAnswer(false);
      setTimeout(() => onExitToMenu(), 2500);
    };
    const onPlayerDisconnected = (data: { message: string }) => {
      setStatusMessage(data?.message ?? "Un jugador se desconectó");
      setTimeout(() => onExitToMenu(), 2000);
    };

    socket.on("players-update", onPlayersUpdate);
    socket.on("waiting-message", onWaiting);
    socket.on("combat-start", onCombatStart);
    socket.on("round-start", onRoundStart);
    socket.on("answer-result", onAnswerResult);
    socket.on("answer-timeout", onAnswerTimeout);
    socket.on("combat-result", onCombatResult);
    socket.on("battle-log", onBattleLog);
    socket.on("level-up", onLevelUp);
    socket.on("receive-hint", onHint);
    socket.on("game-end", onGameEnd);
    socket.on("player-disconnected", onPlayerDisconnected);

    return () => {
      socket.off("players-update", onPlayersUpdate);
      socket.off("waiting-message", onWaiting);
      socket.off("combat-start", onCombatStart);
      socket.off("round-start", onRoundStart);
      socket.off("answer-result", onAnswerResult);
      socket.off("answer-timeout", onAnswerTimeout);
      socket.off("combat-result", onCombatResult);
      socket.off("battle-log", onBattleLog);
      socket.off("level-up", onLevelUp);
      socket.off("receive-hint", onHint);
      socket.off("game-end", onGameEnd);
      socket.off("player-disconnected", onPlayerDisconnected);
    };
  }, [socket, onExitToMenu, level]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const submitAnswer = () => {
    const clean = answer.trim();
    if (!canAnswer || !clean) return;
    socket.emit("submit-answer", { roomId, answer: clean });
  };

  const requestHint = () => {
    if (!canAnswer) return;
    socket.emit("request-hint", { roomId });
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: 20,
        background: "linear-gradient(160deg, #102437, #1f3f2e)",
        color: "white",
        fontFamily: "Segoe UI, sans-serif",
      }}
    >
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>Sala {roomId}</h2>
          <button
            onClick={onExitToMenu}
            style={{ padding: "8px 12px", borderRadius: 8, border: "none", cursor: "pointer" }}
          >
            Salir al menu
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
          <div style={{ background: "#19314a", padding: 14, borderRadius: 10 }}>
            <strong>{myPlayer?.username ?? username}</strong>
            <div>Vida: {myPlayer?.health ?? 100}</div>
            <div>Aciertos: {myPlayer?.correctAnswers ?? 0}</div>
          </div>
          <div style={{ background: "#4a1f1f", padding: 14, borderRadius: 10 }}>
            <strong>{enemyPlayer?.username ?? "Esperando oponente..."}</strong>
            <div>Vida: {enemyPlayer?.health ?? 100}</div>
            <div>Aciertos: {enemyPlayer?.correctAnswers ?? 0}</div>
          </div>
        </div>

        <div style={{ background: "rgba(255,255,255,0.08)", padding: 16, borderRadius: 10, marginBottom: 12 }}>
          <div style={{ marginBottom: 8 }}>
            <strong>Nivel {level}</strong> | <strong>Ronda {round}</strong> | <strong>Tiempo: {timeLeft}s</strong>
          </div>
          <div style={{ fontSize: 20, marginBottom: 10 }}>{question || "Esperando adivinanza..."}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Escribe tu respuesta"
              disabled={!canAnswer}
              style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #4f6b8a" }}
            />
            <button
              onClick={submitAnswer}
              disabled={!canAnswer}
              style={{ padding: "10px 14px", borderRadius: 8, border: "none", cursor: "pointer" }}
            >
              Disparar
            </button>
            <button
              onClick={requestHint}
              disabled={!canAnswer}
              style={{ padding: "10px 14px", borderRadius: 8, border: "none", cursor: "pointer" }}
            >
              Pista
            </button>
          </div>
          {hint && <div style={{ marginTop: 8, color: "#ffe082" }}>Pista: {hint}</div>}
          {answerMessage && <div style={{ marginTop: 8 }}>{answerMessage}</div>}
        </div>

        <div style={{ background: "rgba(0,0,0,0.25)", padding: 12, borderRadius: 10, marginBottom: 10 }}>
          <strong>Estado:</strong> {statusMessage}
        </div>

        <div style={{ background: "rgba(0,0,0,0.25)", padding: 12, borderRadius: 10 }}>
          <strong>Registro de combate</strong>
          <div style={{ marginTop: 8, maxHeight: 220, overflow: "auto", fontSize: 14 }}>
            {logs.length === 0 && <div>Sin eventos todavía...</div>}
            {logs.map((log, index) => (
              <div key={`${index}-${log}`}>{log}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MultiplayerRoom;
