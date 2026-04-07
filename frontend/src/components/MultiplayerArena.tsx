import React, { useEffect, useMemo, useState } from "react";

type PlayerInfo = {
  id: string;
  username: string;
  characterId: number;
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

const MultiplayerArena: React.FC<Props> = ({ socket, username, roomId, onExitToMenu }) => {
  const CHARACTER_SKINS: Record<number, { name: string; color: string; sheet: string; emoji?: string }> = {
    1: { name: "Mago", color: "#7e57c2", sheet: "/sprites/mage_sheet.png" },
    2: { name: "Arquera", color: "#43a047", sheet: "/sprites/archer_sheet.png" },
    3: { name: "Guerrero", color: "#ef5350", sheet: "/sprites/warrior_sheet.png" },
    4: { name: "Ninja", color: "#424242", sheet: "/sprites/ninja_sheet.png" },
    5: { name: "Robot", color: "#29b6f6", sheet: "/sprites/robot_sheet.png" },
  };

  const [players, setPlayers] = useState<PlayerInfo[]>([]);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [timeLeft, setTimeLeft] = useState(0);
  const [level, setLevel] = useState(1);
  const [round, setRound] = useState(0);
  const [canAnswer, setCanAnswer] = useState(false);
  const [isMyTurn, setIsMyTurn] = useState(false);
  const [statusMessage, setStatusMessage] = useState("Esperando que entre el segundo jugador...");
  const [answerMessage, setAnswerMessage] = useState("");
  const [hint, setHint] = useState("");
  const [logs, setLogs] = useState<string[]>([]);
  const [shotFrom, setShotFrom] = useState<"left" | "right" | null>(null);
  const [shotKey, setShotKey] = useState(0);

  const myPlayer = useMemo(() => players.find((p) => p.username === username), [players, username]);
  const enemyPlayer = useMemo(() => players.find((p) => p.username !== username), [players, username]);

  const triggerShot = (from: "left" | "right") => {
    setShotFrom(from);
    setShotKey((prev) => prev + 1);
    setTimeout(() => setShotFrom(null), 500);
  };

  useEffect(() => {
    const onPlayersUpdate = (data: PlayerInfo[]) => setPlayers(data ?? []);
    const onWaiting = (data: { message: string }) => setStatusMessage(data?.message ?? "");
    const onCombatStart = (data: { message: string; level: number }) => {
      setStatusMessage(data?.message ?? "Combate iniciado");
      if (data?.level) setLevel(data.level);
    };
    const onRoundStart = (data: {
      question: string;
      round: number;
      level: number;
      timeLimit: number;
      firstResponderUsername?: string;
    }) => {
      setQuestion(data?.question ?? "");
      setRound(data?.round ?? 0);
      setLevel(data?.level ?? 1);
      setTimeLeft(data?.timeLimit ?? 0);
      setCanAnswer(true);
      setAnswer("");
      setHint("");
      setAnswerMessage("");
      setIsMyTurn((data?.firstResponderUsername ?? "") === username);
      setStatusMessage(
        data?.firstResponderUsername
          ? `Adivinanza activa (30s). Primero responde: ${data.firstResponderUsername}.`
          : "Adivinanza activa (30s)."
      );
    };
    const onAnswerTurn = (data: { username: string }) => {
      const myTurn = (data?.username ?? "") === username;
      setIsMyTurn(myTurn);
      setStatusMessage(myTurn ? "Tu turno: responde y dispara." : `Turno de ${data?.username ?? "oponente"}.`);
    };
    const onWaitTurn = (data: { message: string }) => {
      setAnswerMessage(data?.message ?? "Aun no es tu turno.");
    };
    const onAnswerResult = (data: { message: string }) => {
      setAnswerMessage(data?.message ?? "");
      setIsMyTurn(false);
    };
    const onAnswerTimeout = (data: { message: string }) => {
      setAnswerMessage(data?.message ?? "Se acabo el tiempo.");
      setCanAnswer(false);
      setIsMyTurn(false);
    };
    const onCombatResult = (data: { message: string; winner?: string | null }) => {
      setStatusMessage(data?.message ?? "");
      if (data?.winner) {
        triggerShot(data.winner === username ? "left" : "right");
      }
    };
    const onBattleLog = (data: { message: string }) => {
      setLogs((prev) => [...prev.slice(-11), data?.message ?? ""]);
    };
    const onLevelUp = (data: { level: number; message: string }) => {
      if (data?.level) setLevel(data.level);
      setStatusMessage(data?.message ?? "Subiste de nivel.");
    };
    const onHint = (data: { hint: string }) => setHint(data?.hint ?? "");
    const onGameEnd = (data: { message: string; winnerId?: string; winner?: string }) => {
      if (!!data?.winner && data.winner === username) {
        setStatusMessage("Tu ganaste");
      } else if (!data?.winner && !data?.winnerId) {
        setStatusMessage("Empate");
      } else {
        setStatusMessage("Tu perdiste");
      }
      setAnswerMessage(data?.message ?? "");
      setCanAnswer(false);
      setIsMyTurn(false);
      setTimeout(() => onExitToMenu(), 3500);
    };
    const onPlayerDisconnected = (data: { message: string }) => {
      setStatusMessage(data?.message ?? "Un jugador se desconecto.");
      setTimeout(() => onExitToMenu(), 2000);
    };

    socket.on("players-update", onPlayersUpdate);
    socket.on("waiting-message", onWaiting);
    socket.on("combat-start", onCombatStart);
    socket.on("round-start", onRoundStart);
    socket.on("answer-turn", onAnswerTurn);
    socket.on("wait-turn", onWaitTurn);
    socket.on("answer-result", onAnswerResult);
    socket.on("answer-timeout", onAnswerTimeout);
    socket.on("combat-result", onCombatResult);
    socket.on("battle-log", onBattleLog);
    socket.on("level-up", onLevelUp);
    socket.on("receive-hint", onHint);
    socket.on("game-end", onGameEnd);
    socket.on("player-disconnected", onPlayerDisconnected);
    socket.emit("request-room-sync", { roomId });

    return () => {
      socket.off("players-update", onPlayersUpdate);
      socket.off("waiting-message", onWaiting);
      socket.off("combat-start", onCombatStart);
      socket.off("round-start", onRoundStart);
      socket.off("answer-turn", onAnswerTurn);
      socket.off("wait-turn", onWaitTurn);
      socket.off("answer-result", onAnswerResult);
      socket.off("answer-timeout", onAnswerTimeout);
      socket.off("combat-result", onCombatResult);
      socket.off("battle-log", onBattleLog);
      socket.off("level-up", onLevelUp);
      socket.off("receive-hint", onHint);
      socket.off("game-end", onGameEnd);
      socket.off("player-disconnected", onPlayerDisconnected);
    };
  }, [socket, onExitToMenu, username]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  useEffect(() => {
    if (timeLeft === 0) {
      setCanAnswer(false);
      setIsMyTurn(false);
    }
  }, [timeLeft]);

  const submitAnswer = () => {
    const clean = answer.trim();
    if (!canAnswer || !isMyTurn || !clean) return;
    triggerShot("left");
    socket.emit("submit-answer", { roomId, answer: clean });
  };

  const requestHint = () => {
    if (!canAnswer || !isMyTurn) return;
    socket.emit("request-hint", { roomId });
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: 20,
        background: "radial-gradient(circle at 20% 20%, #244b69, #13282d 70%)",
        color: "white",
        fontFamily: "Segoe UI, sans-serif",
      }}
    >
      <style>{`
        @keyframes sprite-walk {
          from { background-position-x: 0px; }
          to { background-position-x: -256px; }
        }
        @keyframes shot-left-to-right {
          0% { left: 24%; opacity: 1; }
          100% { left: 73%; opacity: 0.2; }
        }
        @keyframes shot-right-to-left {
          0% { left: 73%; opacity: 1; }
          100% { left: 24%; opacity: 0.2; }
        }
      `}</style>

      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h2 style={{ margin: 0 }}>Sala {roomId}</h2>
          <button onClick={onExitToMenu} style={{ padding: "8px 12px", borderRadius: 8, border: "none", cursor: "pointer" }}>
            Salir al menu
          </button>
        </div>

        <div
          style={{
            background: "rgba(255,255,255,0.08)",
            borderRadius: 14,
            padding: 16,
            marginBottom: 14,
            position: "relative",
            overflow: "hidden",
            minHeight: 170,
          }}
        >
          <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", height: 140 }}>
            <div style={{ width: "42%" }}>
              <strong>{myPlayer?.username ?? username}</strong>
              <div
                style={{
                  marginTop: 8,
                  width: 68,
                  height: 68,
                  borderRadius: 12,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 36,
                  background: CHARACTER_SKINS[myPlayer?.characterId || 1]?.color || "#607d8b",
                }}
              >
                {CHARACTER_SKINS[myPlayer?.characterId || 1]?.emoji || "🙂"}
              </div>
              <div style={{ fontSize: 12, opacity: 0.9 }}>{CHARACTER_SKINS[myPlayer?.characterId || 1]?.name || "Heroe"}</div>
              <div style={{ background: "#35506e", borderRadius: 999, height: 10, marginTop: 6 }}>
                <div style={{ width: `${Math.max(0, Math.min(100, myPlayer?.health ?? 100))}%`, background: "#6ddf70", height: "100%", borderRadius: 999 }} />
              </div>
              <div style={{ marginTop: 6 }}>Vida: {myPlayer?.health ?? 100}</div>
              <div>Aciertos: {myPlayer?.correctAnswers ?? 0}</div>
            </div>

            <div style={{ width: "16%", textAlign: "center", fontWeight: "bold" }}>VS</div>

            <div style={{ width: "42%", textAlign: "right" }}>
              <strong>{enemyPlayer?.username ?? "Esperando oponente..."}</strong>
              <div
                style={{
                  marginTop: 8,
                  marginLeft: "auto",
                  width: 68,
                  height: 68,
                  borderRadius: 12,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 36,
                  background: CHARACTER_SKINS[enemyPlayer?.characterId || 1]?.color || "#607d8b",
                }}
              >
                {CHARACTER_SKINS[enemyPlayer?.characterId || 1]?.emoji || "🙂"}
              </div>
              <div style={{ fontSize: 12, opacity: 0.9 }}>{CHARACTER_SKINS[enemyPlayer?.characterId || 1]?.name || "Heroe"}</div>
              <div style={{ background: "#6e3535", borderRadius: 999, height: 10, marginTop: 6 }}>
                <div
                  style={{
                    marginLeft: "auto",
                    width: `${Math.max(0, Math.min(100, enemyPlayer?.health ?? 100))}%`,
                    background: "#ff6f6f",
                    height: "100%",
                    borderRadius: 999,
                  }}
                />
              </div>
              <div style={{ marginTop: 6 }}>Vida: {enemyPlayer?.health ?? 100}</div>
              <div>Aciertos: {enemyPlayer?.correctAnswers ?? 0}</div>
            </div>
          </div>

          {shotFrom && (
            <div
              key={shotKey}
              style={{
                position: "absolute",
                top: "53%",
                width: 14,
                height: 6,
                borderRadius: 999,
                background: "#ffd54f",
                boxShadow: "0 0 12px #ffd54f",
                animation: shotFrom === "left" ? "shot-left-to-right 0.5s linear forwards" : "shot-right-to-left 0.5s linear forwards",
              }}
            />
          )}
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
              placeholder={isMyTurn ? "Escribe tu respuesta" : "Espera tu turno"}
              disabled={!canAnswer || !isMyTurn}
              style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #4f6b8a" }}
            />
            <button onClick={submitAnswer} disabled={!canAnswer || !isMyTurn} style={{ padding: "10px 14px", borderRadius: 8, border: "none", cursor: "pointer" }}>
              Disparar
            </button>
            <button onClick={requestHint} disabled={!canAnswer || !isMyTurn} style={{ padding: "10px 14px", borderRadius: 8, border: "none", cursor: "pointer" }}>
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
            {logs.length === 0 && <div>Sin eventos todavia...</div>}
            {logs.map((log, index) => (
              <div key={`${index}-${log}`}>{log}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MultiplayerArena;
