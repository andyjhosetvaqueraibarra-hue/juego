"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameServer = void 0;
const AdivinanzasLogic_1 = require("./AdivinanzasLogic");
const database_1 = require("../../config/database");
const GameSession_1 = require("../../entities/GameSession");
const PlayerStats_1 = require("../../entities/PlayerStats");
class GameServer {
    constructor(io) {
        this.rooms = new Map();
        this.gameRepository = database_1.AppDataSource.getRepository(GameSession_1.GameSession);
        this.statsRepository = database_1.AppDataSource.getRepository(PlayerStats_1.PlayerStats);
        this.io = io;
        this.setupEventHandlers();
    }
    setupEventHandlers() {
        this.io.on("connection", (socket) => {
            console.log(`Jugador conectado: ${socket.id}`);
            socket.on("create-room", (data) => {
                const username = this.normalizeUsername(data.username);
                const characterId = this.normalizeCharacterId(data.characterId);
                if (!username) {
                    socket.emit("join-error", { message: "Debes ingresar un nombre de jugador." });
                    return;
                }
                const roomId = this.createRoom();
                this.addPlayerToRoom(socket, roomId, username, characterId);
            });
            socket.on("join-room", (data) => {
                const username = this.normalizeUsername(data.username);
                const roomId = this.normalizeRoomId(data.roomId);
                const characterId = this.normalizeCharacterId(data.characterId);
                if (!username) {
                    socket.emit("join-error", { message: "Debes ingresar un nombre de jugador." });
                    return;
                }
                if (!roomId) {
                    socket.emit("join-error", { message: "Debes ingresar un codigo de sala valido." });
                    return;
                }
                if (!this.rooms.has(roomId)) {
                    socket.emit("join-error", { message: "La sala no existe. Verifica el codigo." });
                    return;
                }
                const room = this.rooms.get(roomId);
                if (room.players.size >= 2) {
                    socket.emit("join-error", { message: "La sala ya esta llena." });
                    return;
                }
                this.addPlayerToRoom(socket, roomId, username, characterId);
            });
            socket.on("join-game", (data) => {
                const username = this.normalizeUsername(data.username);
                const characterId = this.normalizeCharacterId(data.characterId);
                if (!username) {
                    socket.emit("join-error", { message: "Debes ingresar un nombre de jugador." });
                    return;
                }
                let roomId = this.normalizeRoomId(data.roomId);
                if (!roomId || !this.rooms.has(roomId)) {
                    roomId = this.createRoom();
                }
                const room = this.rooms.get(roomId);
                if (room.players.size >= 2) {
                    socket.emit("join-error", { message: "La sala ya esta llena." });
                    return;
                }
                this.addPlayerToRoom(socket, roomId, username, characterId);
            });
            socket.on("request-room-sync", (data) => {
                const roomId = this.normalizeRoomId(data?.roomId);
                const room = this.rooms.get(roomId);
                if (!room)
                    return;
                if (!room.players.has(socket.id))
                    return;
                socket.emit("players-update", this.getPlayersInfo(room));
                if (room.players.size < 2) {
                    socket.emit("waiting-message", {
                        message: "Esperando oponente... Comparte el codigo de sala."
                    });
                    return;
                }
                if (!room.combatActive || !room.currentAdivinanza)
                    return;
                const elapsedSeconds = (Date.now() - room.roundStartTime) / 1000;
                const timeLeft = Math.max(0, Math.ceil(AdivinanzasLogic_1.AdivinanzasLogic.getAnswerTime() - elapsedSeconds));
                const firstResponder = room.firstResponderId
                    ? room.players.get(room.firstResponderId)
                    : undefined;
                socket.emit("combat-start", {
                    level: room.currentLevel,
                    message: `Combate en curso. Nivel ${room.currentLevel}.`
                });
                socket.emit("round-start", {
                    round: room.currentRound,
                    question: room.currentAdivinanza.pregunta,
                    timeLimit: timeLeft,
                    level: room.currentLevel,
                    firstResponderId: room.firstResponderId,
                    firstResponderUsername: firstResponder?.username,
                });
            });
            socket.on("request-hint", (data) => {
                const room = this.rooms.get(data.roomId);
                const player = room?.players.get(socket.id);
                if (room && player && room.combatActive && !player.hintUsed && !player.hasAnswered) {
                    player.hintUsed = true;
                    const hint = AdivinanzasLogic_1.AdivinanzasLogic.getHint(room.currentAdivinanza.pregunta);
                    socket.emit("receive-hint", { hint });
                    this.addBattleLog(room, `💡 ${player.username} ha pedido una pista!`, "hint");
                }
            });
            socket.on("submit-answer", (data) => {
                const room = this.rooms.get(data.roomId);
                if (!room || !room.combatActive)
                    return;
                if (room.roundResolved)
                    return;
                const player = room.players.get(socket.id);
                if (!player || player.hasAnswered)
                    return;
                const timeElapsed = (Date.now() - room.roundStartTime) / 1000;
                if (timeElapsed > AdivinanzasLogic_1.AdivinanzasLogic.getAnswerTime()) {
                    socket.emit("answer-timeout", { message: "⏰ ¡Tiempo agotado! No lograste adivinar a tiempo." });
                    return;
                }
                const isCorrect = AdivinanzasLogic_1.AdivinanzasLogic.validateAnswer(data.answer, room.currentAdivinanza.respuesta);
                const damage = isCorrect ? room.currentAdivinanza.damage : 0;
                player.damageDealt = damage;
                player.hasAnswered = true;
                player.answeredAtMs = Date.now();
                if (isCorrect)
                    player.correctAnswers++;
                const resultMessage = isCorrect
                    ? `✅ ¡Correcto! ${player.username} ha acertado la adivinanza y causa ${damage} de daño!`
                    : `❌ ¡Incorrecto! ${player.username} falló la adivinanza. La respuesta era: ${room.currentAdivinanza.respuesta}`;
                socket.emit("answer-result", {
                    correct: isCorrect,
                    damage,
                    correctAnswer: room.currentAdivinanza.respuesta,
                    message: resultMessage,
                });
                this.addBattleLog(room, resultMessage, isCorrect ? "success" : "fail");
                this.io.to(data.roomId).emit("players-update", this.getPlayersInfo(room));
                if (isCorrect && !room.roundResolved) {
                    void this.processRoundResults(data.roomId);
                    return;
                }
                this.checkRoundComplete(data.roomId);
            });
            socket.on("disconnect", () => {
                this.handleDisconnect(socket.id);
            });
        });
    }
    normalizeUsername(username) {
        return (username ?? "").trim().slice(0, 20);
    }
    normalizeRoomId(roomId) {
        return (roomId ?? "").trim().toUpperCase();
    }
    normalizeCharacterId(characterId) {
        if (!characterId || characterId < 1 || characterId > 5)
            return 1;
        return Math.floor(characterId);
    }
    addPlayerToRoom(socket, roomId, username, characterId) {
        const room = this.rooms.get(roomId);
        if (!room) {
            socket.emit("join-error", { message: "La sala no existe." });
            return;
        }
        const player = {
            id: socket.id,
            username,
            characterId,
            health: 100,
            damageDealt: 0,
            hasAnswered: false,
            correctAnswers: 0,
            hintUsed: false,
        };
        socket.join(roomId);
        room.players.set(socket.id, player);
        if (!room.hostId) {
            room.hostId = socket.id;
        }
        room.players.forEach((p) => {
            p.isHost = p.id === room.hostId;
        });
        socket.emit("room-joined", {
            roomId,
            playerId: socket.id,
            hostId: room.hostId,
            isHost: room.hostId === socket.id,
        });
        this.io.to(roomId).emit("players-update", this.getPlayersInfo(room));
        this.io.to(roomId).emit("battle-log", {
            message: `${player.username} se ha unido a la sala.`,
            type: "join"
        });
        if (room.players.size === 2 && !room.combatActive) {
            setTimeout(() => {
                const currentRoom = this.rooms.get(roomId);
                if (!currentRoom)
                    return;
                if (currentRoom.players.size !== 2)
                    return;
                if (currentRoom.combatActive)
                    return;
                void this.startCombat(roomId);
            }, 350);
        }
        else if (room.players.size < 2) {
            this.io.to(roomId).emit("waiting-message", {
                message: "Esperando oponente... Comparte el codigo de sala."
            });
        }
    }
    createRoom() {
        let roomId = "";
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        do {
            roomId = Array.from({ length: 6 })
                .map(() => chars[Math.floor(Math.random() * chars.length)])
                .join("");
        } while (this.rooms.has(roomId));
        this.rooms.set(roomId, {
            id: roomId,
            players: new Map(),
            hostId: undefined,
            currentLevel: 1,
            currentRound: 0,
            combatActive: false,
            roundStartTime: 0,
            currentAdivinanza: null,
            battleLog: [],
            roundResolved: false,
            firstResponderId: undefined,
            lastRoundWinnerId: undefined,
        });
        return roomId;
    }
    async startCombat(roomId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return;
        room.combatActive = true;
        this.addBattleLog(room, `🎮 ¡COMIENZA EL DUELO DE ADIVINANZAS! Nivel ${room.currentLevel}`, "start");
        this.io.to(roomId).emit("combat-start", {
            level: room.currentLevel,
            message: `⚔️ ¡Combate iniciado! Responde las adivinanzas para hacer daño. Nivel ${room.currentLevel} ⚔️`
        });
        await this.startRound(roomId);
    }
    async startRound(roomId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return;
        room.currentRound++;
        const roundNumber = room.currentRound;
        room.currentAdivinanza = AdivinanzasLogic_1.AdivinanzasLogic.getAdivinanzaForLevel(room.currentLevel, room.currentRound);
        room.roundStartTime = Date.now();
        room.roundResolved = false;
        // Resetear estado de jugadores
        room.players.forEach(player => {
            player.damageDealt = 0;
            player.hasAnswered = false;
            player.answeredAtMs = undefined;
            player.hintUsed = false;
        });
        const playerIds = Array.from(room.players.keys());
        if (!room.lastRoundWinnerId || !room.players.has(room.lastRoundWinnerId)) {
            room.lastRoundWinnerId = playerIds[Math.floor(Math.random() * playerIds.length)];
        }
        room.firstResponderId = room.lastRoundWinnerId;
        const firstResponder = room.firstResponderId
            ? room.players.get(room.firstResponderId)
            : undefined;
        this.addBattleLog(room, `📖 Ronda ${room.currentRound}: ${room.currentAdivinanza.pregunta}`, "question");
        this.io.to(roomId).emit("round-start", {
            round: room.currentRound,
            question: room.currentAdivinanza.pregunta,
            timeLimit: AdivinanzasLogic_1.AdivinanzasLogic.getAnswerTime(),
            level: room.currentLevel,
            firstResponderId: room.firstResponderId,
            firstResponderUsername: firstResponder?.username,
        });
        if (firstResponder) {
            this.io.to(roomId).emit("answer-turn", {
                playerId: firstResponder.id,
                username: firstResponder.username,
            });
        }
        setTimeout(() => {
            const currentRoom = this.rooms.get(roomId);
            if (!currentRoom || !currentRoom.combatActive)
                return;
            if (currentRoom.currentRound !== roundNumber)
                return;
            const firstDidAnswer = currentRoom.firstResponderId
                ? currentRoom.players.get(currentRoom.firstResponderId)?.hasAnswered
                : true;
            if (firstDidAnswer)
                return;
            const nextPlayer = Array.from(currentRoom.players.values()).find((p) => p.id !== currentRoom.firstResponderId && !p.hasAnswered);
            if (nextPlayer) {
                this.io.to(roomId).emit("answer-turn", {
                    playerId: nextPlayer.id,
                    username: nextPlayer.username,
                });
            }
        }, GameServer.FIRST_TURN_SECONDS * 1000);
        // Timer para fin del round
        setTimeout(() => {
            this.checkRoundComplete(roomId);
        }, AdivinanzasLogic_1.AdivinanzasLogic.getAnswerTime() * 1000);
    }
    async checkRoundComplete(roomId) {
        const room = this.rooms.get(roomId);
        if (!room || !room.combatActive)
            return;
        if (room.roundResolved)
            return;
        const allAnswered = Array.from(room.players.values()).every(p => p.hasAnswered);
        const timeExpired = (Date.now() - room.roundStartTime) / 1000 >= AdivinanzasLogic_1.AdivinanzasLogic.getAnswerTime();
        if (allAnswered || timeExpired) {
            await this.processRoundResults(roomId);
        }
    }
    async processRoundResults(roomId) {
        const room = this.rooms.get(roomId);
        if (!room)
            return;
        if (room.roundResolved)
            return;
        room.roundResolved = true;
        // Determinar quién acertó la adivinanza (hizo más daño)
        const players = Array.from(room.players.values());
        const correctPlayers = players
            .filter((p) => p.damageDealt > 0)
            .sort((a, b) => {
            const aTime = a.answeredAtMs ?? Number.MAX_SAFE_INTEGER;
            const bTime = b.answeredAtMs ?? Number.MAX_SAFE_INTEGER;
            if (aTime !== bTime)
                return aTime - bTime;
            return b.damageDealt - a.damageDealt;
        });
        const winner = correctPlayers[0];
        const loser = winner ? players.find((p) => p.id !== winner.id) : undefined;
        if (winner && loser) {
            room.lastRoundWinnerId = winner.id;
            loser.health -= winner.damageDealt;
            const combatMessage = `💥 ${winner.username} acierta y causa ${winner.damageDealt} de daño a ${loser.username}! Salud restante: ${loser.health}`;
            this.addBattleLog(room, combatMessage, "damage");
            this.io.to(roomId).emit("combat-result", {
                winner: winner.username,
                winnerId: winner.id,
                damage: winner.damageDealt,
                loserHealth: loser.health,
                message: combatMessage,
            });
            if (loser.health <= 0) {
                const victoryMessage = `🏆 ¡${winner.username} ha derrotado a ${loser.username} con ingenio y conocimiento! 🏆`;
                this.addBattleLog(room, victoryMessage, "victory");
                await this.endGame(roomId, winner, loser);
                return;
            }
        }
        else {
            const noDamageMessage = "😅 ¡Nadie acertó la adivinanza! La ronda termina sin daño.";
            this.addBattleLog(room, noDamageMessage, "info");
            this.io.to(roomId).emit("combat-result", {
                winner: null,
                winnerId: null,
                damage: 0,
                message: noDamageMessage,
            });
        }
        this.io.to(roomId).emit("players-update", this.getPlayersInfo(room));
        // Verificar si se completó el nivel (3 adivinanzas por nivel)
        if (room.currentRound >= 3) {
            if (room.currentLevel < 5) {
                room.currentLevel++;
                room.currentRound = 0;
                const levelUpMessage = `🎉 ¡AVANZAN AL NIVEL ${room.currentLevel}! Adivinanzas más difíciles te esperan 🎉`;
                this.addBattleLog(room, levelUpMessage, "levelup");
                this.io.to(roomId).emit("level-up", {
                    level: room.currentLevel,
                    message: levelUpMessage
                });
            }
            else {
                const completeMessage = "🏅 ¡INCREÍBLE! Ambos jugadores completaron los 5 niveles. ¡Son unos maestros de las adivinanzas! 🏅";
                this.addBattleLog(room, completeMessage, "complete");
                await this.endGame(roomId, null, null, true);
                return;
            }
        }
        // Siguiente ronda después de 3 segundos
        setTimeout(() => this.startRound(roomId), 3000);
    }
    async endGame(roomId, winner, loser, tie) {
        const room = this.rooms.get(roomId);
        if (!room)
            return;
        room.combatActive = false;
        // Guardar estadísticas de la partida
        try {
            const gameSession = new GameSession_1.GameSession();
            gameSession.roomId = roomId;
            gameSession.players = Array.from(room.players.values()).map(p => p.username);
            gameSession.currentLevel = room.currentLevel;
            gameSession.endTime = new Date();
            gameSession.combatResults = room.battleLog.map((log, index) => ({
                round: index,
                message: log,
                timestamp: new Date(),
            }));
            await this.gameRepository.save(gameSession);
            // Actualizar puntuaciones de jugadores
            for (const player of room.players.values()) {
                let stats = await this.statsRepository.findOneBy({ username: player.username });
                if (!stats) {
                    stats = new PlayerStats_1.PlayerStats();
                    stats.username = player.username;
                    stats.totalGames = 0;
                    stats.totalWins = 0;
                    stats.totalLosses = 0;
                    stats.totalScore = 0;
                    stats.totalCorrectAnswers = 0;
                }
                stats.totalGames++;
                if (winner && winner.id === player.id)
                    stats.totalWins++;
                if (!tie && loser && loser.id === player.id)
                    stats.totalLosses++;
                stats.totalScore += player.damageDealt;
                stats.totalCorrectAnswers += player.correctAnswers;
                await this.statsRepository.save(stats);
            }
        }
        catch (error) {
            console.error("No se pudieron guardar estadisticas en MongoDB:", error);
        }
        const endMessage = tie
            ? "🤝 ¡EMPATE! Ambos demostraron ser grandes adivinadores. ¡Gran partida! 🤝"
            : `👑 ${winner?.username} ha ganado el duelo de adivinanzas con ${winner?.correctAnswers} respuestas correctas! 👑`;
        this.io.to(roomId).emit("game-end", {
            winner: winner?.username,
            winnerId: winner?.id,
            message: endMessage,
            stats: Array.from(room.players.values()).map(p => ({
                username: p.username,
                correctAnswers: p.correctAnswers,
                finalHealth: p.health,
            })),
        });
        // Limpiar sala después de 10 segundos
        setTimeout(() => {
            this.rooms.delete(roomId);
        }, 10000);
    }
    addBattleLog(room, message, type) {
        room.battleLog.push(`[${new Date().toLocaleTimeString()}] ${message}`);
        this.io.to(room.id).emit("battle-log", { message, type, timestamp: Date.now() });
    }
    getPlayersInfo(room) {
        return Array.from(room.players.values()).map(p => ({
            id: p.id,
            username: p.username,
            characterId: p.characterId,
            isHost: p.id === room.hostId,
            health: p.health,
            damageDealt: p.damageDealt,
            correctAnswers: p.correctAnswers,
        }));
    }
    handleDisconnect(playerId) {
        for (const [roomId, room] of this.rooms.entries()) {
            if (room.players.has(playerId)) {
                const player = room.players.get(playerId);
                room.players.delete(playerId);
                if (room.hostId === playerId) {
                    room.hostId = Array.from(room.players.keys())[0];
                    room.players.forEach((p) => {
                        p.isHost = p.id === room.hostId;
                    });
                }
                this.io.to(roomId).emit("player-disconnected", {
                    playerId,
                    message: `😢 ${player?.username} ha abandonado la arena...`
                });
                this.io.to(roomId).emit("players-update", this.getPlayersInfo(room));
                this.addBattleLog(room, `⚠️ ${player?.username} se ha desconectado. Partida cancelada.`, "disconnect");
                if (room.players.size === 0) {
                    this.rooms.delete(roomId);
                }
                else {
                    // Si un jugador se desconecta, terminar la partida
                    const remainingPlayer = Array.from(room.players.values())[0];
                    this.endGame(roomId, remainingPlayer, undefined, false);
                }
                break;
            }
        }
    }
}
exports.GameServer = GameServer;
GameServer.FIRST_TURN_SECONDS = 12;
//# sourceMappingURL=GameServer.js.map