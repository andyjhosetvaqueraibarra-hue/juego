import React, { useEffect, useRef, useState } from 'react';
import kaboom from 'kaboom';

// Configuración de personajes
const CHARACTERS = {
  1: { name: "🧙 Mago", speed: 200, jumpPower: 500, color: [0.5, 0.2, 0.8], sprite: "magician" },
  2: { name: "🏹 Arquera", speed: 250, jumpPower: 450, color: [0.2, 0.8, 0.3], sprite: "archer" },
  3: { name: "⚔️ Guerrero", speed: 180, jumpPower: 550, color: [0.8, 0.3, 0.2], sprite: "warrior" },
  4: { name: "🔫 Pistolero", speed: 280, jumpPower: 400, color: [0.9, 0.7, 0.1], sprite: "gunslinger" },
  5: { name: "🌀 Ninja", speed: 300, jumpPower: 600, color: [0.1, 0.1, 0.1], sprite: "ninja" },
};

// Configuración de escenarios
const SCENARIOS = {
  1: { name: "🏰 Castillo Medieval", background: [0.3, 0.2, 0.4], platformColor: [0.5, 0.4, 0.3] },
  2: { name: "🌋 Volcán Infernal", background: [0.4, 0.1, 0.1], platformColor: [0.6, 0.2, 0.1] },
  3: { name: "❄️ Tundra Helada", background: [0.7, 0.8, 0.9], platformColor: [0.5, 0.6, 0.7] },
  4: { name: "🌌 Espacio Exterior", background: [0.1, 0.1, 0.3], platformColor: [0.3, 0.3, 0.5] },
  5: { name: "🏝️ Isla Tropical", background: [0.2, 0.5, 0.3], platformColor: [0.6, 0.4, 0.2] },
};

const GameScene: React.FC<{ socket: any; username: string; roomId: string }> = ({ 
  socket, username, roomId 
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentLevel, setCurrentLevel] = useState(1);
  const [currentCharacter, setCurrentCharacter] = useState(1);
  const [gameStarted, setGameStarted] = useState(false);
  const [players, setPlayers] = useState<any[]>([]);
  const [health, setHealth] = useState(100);
  const [score, setScore] = useState(0);
  const [question, setQuestion] = useState('');
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizAnswer, setQuizAnswer] = useState('');
  const [quizTimeLeft, setQuizTimeLeft] = useState(10);
  const [gameResult, setGameResult] = useState('');

  useEffect(() => {
    if (!canvasRef.current || !gameStarted) return;
    
    const k = kaboom({
      canvas: canvasRef.current,
      width: 1200,
      height: 600,
      background: SCENARIOS[currentLevel as keyof typeof SCENARIOS].background.map((value) =>
        value <= 1 ? Math.round(value * 255) : Math.round(value)
      ) as [number, number, number],
      global: false,
    });
    
    const scaleColor = (value: number) => (value <= 1 ? Math.round(value * 255) : Math.round(value));
    const color = (r: number | number[], g?: number, b?: number) => {
      if (Array.isArray(r)) {
        return k.color(scaleColor(r[0]), scaleColor(r[1]), scaleColor(r[2]));
      }
      return k.color(scaleColor(r), scaleColor(g ?? r), scaleColor(b ?? r));
    };

    // Evita romper el juego si los archivos de audio no existen.
    const playSafe = (src: string) => {
      const audio = new Audio(src);
      audio.play().catch(() => {});
    };
    
    // Escena principal del juego
    k.scene("game", () => {
      // Configuración del mundo
      k.setGravity(1200);
      
      // Jugador
      const player = k.add([
        k.rect(32, 40),
        k.pos(100, 400),
        k.area(),
        k.body({ jumpForce: CHARACTERS[currentCharacter as keyof typeof CHARACTERS].jumpPower }),
        color(CHARACTERS[currentCharacter as keyof typeof CHARACTERS].color),
        "player",
        {
          speed: CHARACTERS[currentCharacter as keyof typeof CHARACTERS].speed,
          health: 100,
          maxHealth: 100,
          lastShot: 0,
          shootDelay: 0.3,
        }
      ]);
      
      // Controles
      k.onKeyPress("space", () => {
        if (player.isGrounded()) {
          player.jump();
          playSafe("/jump.mp3");
        }
      });
      
      k.onKeyDown("right", () => {
        player.move(player.speed, 0);
      });
      
      k.onKeyDown("left", () => {
        player.move(-player.speed, 0);
      });
      
      // Disparar con click izquierdo
      k.onMousePress("left", () => {
        const now = Date.now() / 1000;
        if (now - player.lastShot > player.shootDelay) {
          player.lastShot = now;
          
          // Obtener dirección del mouse
          const mousePos = k.mousePos();
          const angle = Math.atan2(mousePos.y - player.pos.y, mousePos.x - player.pos.x);
          
          // Crear bala
          const bullet = k.add([
            k.rect(8, 8),
            k.pos(player.pos.x, player.pos.y),
            k.area({ width: 8, height: 8 }),
            k.move(angle, 600),
            color(255, 220, 60),
            k.offscreen({ destroy: true }),
            "bullet",
          ]);
          
          playSafe("/shoot.mp3");
          
          // Destruir bala después de 2 segundos
          k.wait(2, () => {
            if (bullet.exists()) k.destroy(bullet);
          });
        }
      });
      
      // Crear plataformas
      const platforms = [
        // Suelo principal
        k.add([k.rect(1200, 40), k.pos(0, 560), k.area(), k.body({ isStatic: true }), color(0.4, 0.3, 0.2), "platform"]),
        
        // Plataformas flotantes
        k.add([k.rect(200, 20), k.pos(100, 480), k.area(), k.body({ isStatic: true }), color(0.5, 0.4, 0.3), "platform"]),
        k.add([k.rect(150, 20), k.pos(400, 420), k.area(), k.body({ isStatic: true }), color(0.5, 0.4, 0.3), "platform"]),
        k.add([k.rect(180, 20), k.pos(650, 360), k.area(), k.body({ isStatic: true }), color(0.5, 0.4, 0.3), "platform"]),
        k.add([k.rect(200, 20), k.pos(900, 300), k.area(), k.body({ isStatic: true }), color(0.5, 0.4, 0.3), "platform"]),
        k.add([k.rect(120, 20), k.pos(1100, 240), k.area(), k.body({ isStatic: true }), color(0.5, 0.4, 0.3), "platform"]),
        
        // Plataforma superior
        k.add([k.rect(300, 20), k.pos(450, 200), k.area(), k.body({ isStatic: true }), color(0.5, 0.4, 0.3), "platform"]),
      ];
      
      // Crear bloques destructibles
      const destructibleBlocks = [];
      const blockPositions = [
        { x: 200, y: 520, health: 3 },
        { x: 350, y: 520, health: 2 },
        { x: 500, y: 460, health: 4 },
        { x: 700, y: 400, health: 3 },
        { x: 850, y: 400, health: 2 },
        { x: 1000, y: 340, health: 5 },
        { x: 1150, y: 280, health: 3 },
      ];
      
      blockPositions.forEach(pos => {
        const block = k.add([
          k.rect(50, 50),
          k.pos(pos.x, pos.y),
          k.area(),
          k.body({ isStatic: true }),
          color(0.6, 0.4, 0.2),
          "block",
          {
            health: pos.health,
            maxHealth: pos.health,
          }
        ]);
        destructibleBlocks.push(block);
      });
      
      // Crear enemigos
      const enemies = [];
      const enemyPositions = [
        { x: 300, y: 460, type: "melee", health: 50, damage: 15 },
        { x: 550, y: 400, type: "ranged", health: 40, damage: 10 },
        { x: 750, y: 340, type: "melee", health: 60, damage: 20 },
        { x: 950, y: 280, type: "ranged", health: 45, damage: 12 },
        { x: 1050, y: 220, type: "boss", health: 150, damage: 30 },
      ];
      
      enemyPositions.forEach(pos => {
        const enemy = k.add([
          k.rect(40, 40),
          k.pos(pos.x, pos.y),
          k.area({ width: 40, height: 40 }),
          k.body(),
          color(pos.type === "boss" ? 255 : 204, 51, 51),
          "enemy",
          {
            type: pos.type,
            health: pos.health,
            maxHealth: pos.health,
            damage: pos.damage,
            lastShot: 0,
          }
        ]);
        enemies.push(enemy);
      });
      
      // Crear items coleccionables
      const items = [];
      for (let i = 0; i < 20; i++) {
        const item = k.add([
          k.circle(10),
          k.pos(k.rand(50, 1150), k.rand(100, 500)),
          k.area({ width: 20, height: 20 }),
          color(255, 204, 0),
          "item",
        ]);
        items.push(item);
      }
      
      // Corazones para recuperar vida
      const hearts = [];
      for (let i = 0; i < 5; i++) {
        const heart = k.add([
          k.rect(18, 18),
          k.pos(k.rand(50, 1150), k.rand(100, 500)),
          k.area({ width: 20, height: 20 }),
          color(255, 51, 51),
          "heart",
        ]);
        hearts.push(heart);
      }
      
      // Colisiones con items
      player.onCollide("item", (item) => {
        k.destroy(item);
        playSafe("/collect.mp3");
        setScore(prev => prev + 10);
        socket.emit("collect-points", { roomId, username, points: 10 });
      });
      
      // Colisiones con corazones
      player.onCollide("heart", (heart) => {
        k.destroy(heart);
        const newHealth = Math.min(player.health + 20, player.maxHealth);
        player.health = newHealth;
        setHealth(newHealth);
        playSafe("/collect.mp3");
        socket.emit("heal-player", { roomId, username, health: newHealth });
      });
      
      // Colisiones con balas
      k.onCollide("bullet", "enemy", (bullet, enemy) => {
        k.destroy(bullet);
        enemy.health -= 25;
        playSafe("/hit.mp3");
        
        if (enemy.health <= 0) {
          k.destroy(enemy);
          setScore(prev => prev + 50);
          socket.emit("enemy-defeated", { roomId, username, points: 50 });
          
          // Verificar si todos los enemigos están muertos
          const remainingEnemies = k.get("enemy").length;
          if (remainingEnemies === 0) {
            showLevelComplete();
          }
        } else {
          // Mostrar daño en enemigo
          enemy.color = k.rgb(255, 255, 255);
          k.wait(0.1, () => {
            if (enemy.exists()) enemy.color = k.rgb(204, 51, 51);
          });
        }
      });
      
      // Colisiones con enemigos
      player.onCollide("enemy", (enemy) => {
        player.health -= enemy.damage;
        setHealth(player.health);
        playSafe("/hit.mp3");
        
        // Knockback
        const dir = player.pos.sub(enemy.pos).unit();
        player.move(dir.scale(200));
        
        if (player.health <= 0) {
          gameOver(false);
        }
      });
      
      // Ataque de enemigos a distancia
      k.onUpdate(() => {
        const now = Date.now() / 1000;
        enemies.forEach(enemy => {
          if (enemy.type === "ranged" && enemy.exists()) {
            if (now - (enemy.lastShot || 0) > 1.5) {
              enemy.lastShot = now;
              
              // Disparar proyectil
              const dir = player.pos.sub(enemy.pos).unit();
              const projectile = k.add([
                k.rect(10, 5),
                k.pos(enemy.pos.x, enemy.pos.y),
                k.area(),
                k.move(dir.angle(), 300),
                color(255, 0, 0),
                "enemyBullet",
              ]);
              
              k.wait(2, () => {
                if (projectile.exists()) k.destroy(projectile);
              });
            }
          }
        });
      });
      
      // Colisiones con proyectiles enemigos
      player.onCollide("enemyBullet", (bullet) => {
        k.destroy(bullet);
        player.health -= 10;
        setHealth(player.health);
        playSafe("/hit.mp3");
        
        if (player.health <= 0) {
          gameOver(false);
        }
      });
      
      // Colisiones con bloques
      k.onCollide("bullet", "block", (bullet, block) => {
        k.destroy(bullet);
        block.health--;
        
        if (block.health <= 0) {
          // Efecto de explosión
          const explosion = k.add([
            k.rect(30, 30),
            k.pos(block.pos.x, block.pos.y),
            color(255, 128, 0),
            k.lifespan(0.2),
          ]);
          k.destroy(block);
          setScore(prev => prev + 20);
        } else {
          // Cambiar color según salud restante
          const healthPercent = block.health / block.maxHealth;
          block.color = k.rgb(153 * healthPercent, 102 * healthPercent, 51);
        }
      });
      
      // Mostrar UI
      const healthText = k.add([
        k.text(`❤️ ${player.health}`, { size: 24 }),
        k.pos(20, 20),
        k.fixed(),
      ]);
      
      const scoreText = k.add([
        k.text(`⭐ ${score}`, { size: 24 }),
        k.pos(20, 50),
        k.fixed(),
      ]);
      
      const levelText = k.add([
        k.text(`🌍 Nivel ${currentLevel}: ${SCENARIOS[currentLevel as keyof typeof SCENARIOS].name}`, { size: 20 }),
        k.pos(20, 80),
        k.fixed(),
      ]);
      
      const characterText = k.add([
        k.text(`${CHARACTERS[currentCharacter as keyof typeof CHARACTERS].name}`, { size: 20 }),
        k.pos(20, 110),
        k.fixed(),
      ]);
      
      // Actualizar UI
      k.onUpdate(() => {
        healthText.text = `❤️ ${Math.max(0, player.health)}`;
        scoreText.text = `⭐ ${score}`;
      });
      
      // Función para mostrar completado de nivel
      const showLevelComplete = () => {
        k.wait(1, () => {
          if (currentLevel < 5) {
            setCurrentLevel(prev => prev + 1);
            setGameStarted(false);
            setShowQuiz(true);
            generateQuizQuestion();
          } else {
            gameOver(true);
          }
        });
      };
      
      // Función de game over
      const gameOver = (won: boolean) => {
        socket.emit("game-finished", { 
          roomId, 
          username, 
          won, 
          score,
          level: currentLevel 
        });
        setGameResult(won ? "¡Victoria! Completaste todos los niveles" : "Game Over");
        setGameStarted(false);
      };
    });
    
    k.go("game");
    
    return () => {
      (k as any).destroy?.();
      (k as any).quit?.();
    };
  }, [gameStarted, currentLevel, currentCharacter]);
  
  // Generar pregunta de adivinanza al pasar nivel
  const generateQuizQuestion = () => {
    const questions = [
      { q: "Oro parece, plata no es. ¿Qué es?", a: "plátano" },
      { q: "Blanca por dentro, verde por fuera. ¿Qué es?", a: "pera" },
      { q: "¿Qué cosa es que cuanto más grande es, menos se ve?", a: "oscuridad" },
      { q: "Tengo agujas y no sé coser, tengo números y no sé leer. ¿Qué soy?", a: "reloj" },
      { q: "Vuelo sin alas, lloro sin ojos. ¿Qué soy?", a: "nube" },
      { q: "¿Qué es lo que se moja mientras más se seca?", a: "toalla" },
      { q: "¿Qué tiene dientes pero no come?", a: "ajo" },
      { q: "Llevo a todos mis hijos a cuestas, ¿qué soy?", a: "árbol" },
    ];
    const randomQ = questions[Math.floor(Math.random() * questions.length)];
    setQuestion(randomQ.q);
    setQuizAnswer('');
    
    // Timer para quiz
    let timeLeft = 10;
    const timer = setInterval(() => {
      timeLeft--;
      setQuizTimeLeft(timeLeft);
      if (timeLeft <= 0) {
        clearInterval(timer);
        setShowQuiz(false);
        setGameStarted(true);
      }
    }, 1000);
  };
  
  const submitQuizAnswer = () => {
    const correctAnswers = ["plátano", "banana", "pera", "oscuridad", "reloj", "nube", "toalla", "ajo", "árbol"];
    if (correctAnswers.some(ans => quizAnswer.toLowerCase().includes(ans))) {
      setScore(prev => prev + 100);
      alert("¡Correcto! +100 puntos");
    }
    setShowQuiz(false);
    setGameStarted(true);
  };
  
  const selectCharacter = (charId: number) => {
    setCurrentCharacter(charId);
  };
  
  if (!gameStarted && !showQuiz) {
    return (
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
      }}>
        <div style={{
          background: 'white',
          borderRadius: 20,
          padding: 40,
          maxWidth: 800,
          textAlign: 'center',
        }}>
          <h1>🎮 Arena de Plataformas 🎮</h1>
          <p style={{ marginTop: 0, fontWeight: "bold" }}>Codigo de sala: {roomId}</p>
          
          <div style={{ marginBottom: 30 }}>
            <h2>Elige tu personaje:</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10 }}>
              {Object.entries(CHARACTERS).map(([id, char]) => (
                <button
                  key={id}
                  onClick={() => selectCharacter(parseInt(id))}
                  style={{
                    padding: 15,
                    background: currentCharacter === parseInt(id) ? '#4CAF50' : '#ddd',
                    border: 'none',
                    borderRadius: 10,
                    cursor: 'pointer',
                    fontSize: 16,
                  }}
                >
                  <div style={{ fontSize: 30 }}>{char.name.split(' ')[0]}</div>
                  <div>{char.name}</div>
                  <div style={{ fontSize: 12 }}>⚡ {char.speed} 🦘 {char.jumpPower}</div>
                </button>
              ))}
            </div>
          </div>
          
          <div style={{ marginBottom: 30 }}>
            <h2>Escenario actual: {SCENARIOS[currentLevel as keyof typeof SCENARIOS].name}</h2>
            <div style={{ 
              width: '100%', 
              height: 10, 
              background: '#ddd',
              borderRadius: 5,
              overflow: 'hidden',
            }}>
              <div style={{
                width: `${(currentLevel / 5) * 100}%`,
                height: '100%',
                background: '#4CAF50',
                transition: 'width 0.3s',
              }} />
            </div>
            <p>Nivel {currentLevel} de 5</p>
          </div>
          
          <button
            onClick={() => setGameStarted(true)}
            style={{
              padding: '15px 40px',
              fontSize: 20,
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: 10,
              cursor: 'pointer',
            }}
          >
            🚀 Comenzar Aventura 🚀
          </button>
          
          {players.length > 0 && (
            <div style={{ marginTop: 30 }}>
              <h3>Jugadores en línea:</h3>
              {players.map(p => (
                <div key={p.id}>{p.username} - Puntuación: {p.score}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  
  if (showQuiz) {
    return (
      <div style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: 'rgba(0,0,0,0.9)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 1000,
      }}>
        <div style={{
          background: 'white',
          padding: 40,
          borderRadius: 20,
          textAlign: 'center',
          maxWidth: 500,
        }}>
          <h2>📚 ¡Adivina para continuar! 📚</h2>
          <p style={{ fontSize: 24, margin: 20 }}>{question}</p>
          <p>Tiempo: {quizTimeLeft} segundos</p>
          <input
            type="text"
            value={quizAnswer}
            onChange={(e) => setQuizAnswer(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && submitQuizAnswer()}
            placeholder="Tu respuesta..."
            style={{
              padding: 10,
              width: '100%',
              marginBottom: 10,
              fontSize: 16,
            }}
          />
          <button
            onClick={submitQuizAnswer}
            style={{
              padding: '10px 20px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: 5,
              cursor: 'pointer',
            }}
          >
            Responder
          </button>
        </div>
      </div>
    );
  }
  
  return (
    <div style={{ position: 'relative' }}>
      <canvas ref={canvasRef} style={{ border: '2px solid #333' }} />
      <div style={{
        position: 'absolute',
        top: 10,
        right: 10,
        background: 'rgba(0,0,0,0.7)',
        color: 'white',
        padding: '6px 10px',
        borderRadius: 8,
        fontSize: 14,
      }}>
        Sala: {roomId}
      </div>
      {gameResult && (
        <div style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          background: 'rgba(0,0,0,0.95)',
          padding: 40,
          borderRadius: 20,
          color: 'white',
          textAlign: 'center',
          zIndex: 1000,
        }}>
          <h2>{gameResult}</h2>
          <p>Puntuación final: {score}</p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 20px',
              background: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: 5,
              cursor: 'pointer',
              marginTop: 20,
            }}
          >
            Jugar de nuevo
          </button>
        </div>
      )}
    </div>
  );
};

export default GameScene;
