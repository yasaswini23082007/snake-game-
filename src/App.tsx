import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, MonitorPlay, AlertTriangle, RefreshCw, Volume2, Gamepad2, Hexagon, ShieldAlert, ArrowDownRight, ArrowDownLeft } from 'lucide-react';

// --- Constants ---
const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 }; // Moving up initially
const SPEED = 75; // ms per tick

const TRACKS = [
  {
    title: "Synthwave Alpha (AI)",
    artist: "NeonBot",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    color: "#0ff", // Cyan glow
    glowClass: "shadow-[0_0_20px_#0ff]"
  },
  {
    title: "Cybernetic Groove (AI)",
    artist: "AlgoRhythm",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3",
    color: "#f0f", // Magenta glow
    glowClass: "shadow-[0_0_20px_#f0f]"
  },
  {
    title: "Quantum Drift (AI)",
    artist: "NuNet",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-14.mp3",
    color: "#39ff14", // Lime glow
    glowClass: "shadow-[0_0_20px_#39ff14]"
  }
];

const generateFood = (snake: {x: number, y: number}[]) => {
  let newFood;
  while (true) {
    newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
    // Ensure food doesn't spawn on the snake
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (!isOnSnake) break;
  }
  return newFood;
};

export default function App() {
  // --- Music Player State ---
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrack, setCurrentTrack] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  // --- Snake Game State ---
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [nextDirection, setNextDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 }); // Initial food pos
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  const currentColor = TRACKS[currentTrack].color;
  const currentGlow = TRACKS[currentTrack].glowClass;

  // --- Audio Effects ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio play blocked", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const skipTrack = (forward: boolean) => {
    let next = forward ? currentTrack + 1 : currentTrack - 1;
    if (next >= TRACKS.length) next = 0;
    if (next < 0) next = TRACKS.length - 1;
    setCurrentTrack(next);
    // Auto play if we change tracks while playing
    if (isPlaying && audioRef.current) {
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => setIsPlaying(false));
    }
  };

  const handleAudioEnded = () => skipTrack(true);

  // --- Game Loop ---
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const moveSnake = () => {
      setSnake((prev) => {
        const head = prev[0];
        const newHead = { x: head.x + nextDirection.x, y: head.y + nextDirection.y };

        // Check Wall Collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prev;
        }

        // Check Self Collision
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prev;
        }

        const newSnake = [newHead, ...prev];

        // Check Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 100);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        setDirection(nextDirection); // Successfully moved in this direction
        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, SPEED);
    return () => clearInterval(intervalId);
  }, [gameStarted, gameOver, nextDirection, food]);

  // --- Keyboard Handling ---
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrows and space
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (!gameStarted && e.key === " ") {
        setGameStarted(true);
        if (!isPlaying) setIsPlaying(true);
        return;
      }

      if (gameOver && e.key === " ") {
        resetGame();
        return;
      }

      setNextDirection((prevDir) => {
        switch (e.key) {
          case 'ArrowUp':
          case 'w':
          case 'W':
            return direction.y !== 1 ? { x: 0, y: -1 } : prevDir;
          case 'ArrowDown':
          case 's':
          case 'S':
            return direction.y !== -1 ? { x: 0, y: 1 } : prevDir;
          case 'ArrowLeft':
          case 'a':
          case 'A':
            return direction.x !== 1 ? { x: -1, y: 0 } : prevDir;
          case 'ArrowRight':
          case 'd':
          case 'D':
            return direction.x !== -1 ? { x: 1, y: 0 } : prevDir;
          default:
            return prevDir;
        }
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, gameStarted, gameOver, isPlaying]);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setNextDirection(INITIAL_DIRECTION);
    setFood(generateFood(INITIAL_SNAKE));
    setScore(0);
    setGameOver(false);
    setGameStarted(true);
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden font-sans text-white select-none">
      {/* Immersive Audio Glow Background */}
      <div className="absolute inset-0 flex items-center justify-center opacity-[0.15] pointer-events-none transition-all duration-1000">
        <div 
          className="w-[800px] h-[800px] rounded-full blur-[120px] transition-colors duration-1000"
          style={{ backgroundColor: currentColor }}
        />
      </div>

      <div className="z-10 flex flex-col w-full max-w-lg md:max-w-2xl gap-8">
        
        {/* Header Region */}
        <div className="flex justify-between items-end border-b border-gray-800 pb-4">
          <div>
            <h1 
              className="text-3xl md:text-5xl font-black italic tracking-tighter"
              style={{ color: '#fff', textShadow: `0 0 15px ${currentColor}` }}
            >
              NEON SNAKE
            </h1>
            <div className="text-[10px] uppercase tracking-[0.3em] text-gray-500 mt-2 ml-1 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: currentColor }}></span>
              System Online
            </div>
          </div>
          <div className="relative mt-2" style={{ filter: `drop-shadow(0 0 8px ${currentColor}80)` }}>
            {/* The neon border using clip-path */}
            <div 
              className="absolute inset-0 transition-colors duration-300"
              style={{
                backgroundColor: currentColor,
                clipPath: 'polygon(20px 0, 100% 0, 100% 100%, 0 100%, 0 20px)'
              }}
            />
            {/* The inner dark background */}
            <div 
              className="absolute inset-[2px] bg-[#050505] transition-colors duration-300"
              style={{
                clipPath: 'polygon(19px 0, 100% 0, 100% 100%, 0 100%, 0 19px)'
              }}
            />
            {/* Score Content */}
            <div className="relative z-10 px-6 py-2 text-right flex flex-col items-end min-w-[140px]">
              <p className="text-[10px] text-gray-400 uppercase tracking-widest pb-1">Score</p>
              <p 
                className="text-3xl md:text-4xl font-bold font-mono tracking-wider transition-colors duration-300 leading-none"
                style={{ color: currentColor, textShadow: `0 0 10px ${currentColor}` }}
              >
                {score.toString().padStart(5, '0')}
              </p>
            </div>
          </div>
        </div>

        {/* Game Main Area */}
        <div className="flex justify-center items-center w-full">
          <div 
            className={`relative bg-[#0a0a0a] border-2 transition-colors duration-500 rounded-lg overflow-hidden ${currentGlow}`}
            style={{ 
              borderColor: currentColor, 
              width: '100%',
              maxWidth: '500px',
              aspectRatio: '1/1' // Keep it a perfect square
            }}
          >
            {/* Grid Rendering */}
            <div 
              className="absolute inset-0 grid" 
              style={{ 
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              }}
            >
              {/* Render Food */}
              <div
                className="rounded-full flex items-center justify-center animate-pulse"
                style={{
                  gridColumnStart: food.x + 1,
                  gridRowStart: food.y + 1,
                  backgroundColor: '#fff',
                  boxShadow: `0 0 15px 2px #fff`,
                  margin: '10%'
                }}
              />
              
              {/* Render Snake */}
              {snake.map((segment, index) => {
                const isHead = index === 0;
                // Trail ratio goes from 1 (head) to 0 (tip of tail)
                const trailRatio = Math.max(0, 1 - (index / snake.length));
                
                return (
                  <div
                    key={`${segment.x}-${segment.y}`}
                    style={{
                      gridColumnStart: segment.x + 1,
                      gridRowStart: segment.y + 1,
                      backgroundColor: isHead ? '#fff' : currentColor,
                      boxShadow: isHead 
                        ? `0 0 20px 2px #fff, 0 0 15px ${currentColor}` 
                        : `0 0 ${10 + trailRatio * 20}px ${currentColor}, 0 0 ${trailRatio * 10}px ${currentColor}80`,
                      borderRadius: isHead ? '4px' : '50%', // Round segments for a comet-like trail
                      transform: isHead ? 'scale(1.2)' : `scale(${0.35 + (trailRatio * 0.6)})`, // Diminish size towards tail
                      opacity: Math.max(0.15, trailRatio + 0.1), // Stronger fade effect
                      zIndex: isHead ? 10 : 1,
                      transition: 'transform 0.15s ease-out, opacity 0.15s ease-out'
                    }}
                  />
                );
              })}
            </div>

            {/* Overlays */}
            {!gameStarted && !gameOver && (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6 z-20">
                <h2 
                  className="glitch-text text-5xl md:text-6xl mb-6 tracking-widest text-[#fff]"
                  style={{ textShadow: `0 0 20px ${currentColor}` }}
                  data-text="READY?"
                >
                  READY?
                </h2>
                
                <MonitorPlay className="w-12 h-12 mb-6 opacity-80" style={{ color: currentColor, filter: `drop-shadow(0 0 10px ${currentColor})` }} />
                
                <div className="flex flex-col gap-4 mb-8 w-full max-w-[280px]">
                  <div className="flex items-center justify-start gap-4 text-gray-300 bg-white/5 px-4 py-2 rounded-lg border border-white/10 relative overflow-hidden">
                    <Gamepad2 className="w-6 h-6 shrink-0 relative z-10" style={{ color: currentColor, filter: `drop-shadow(0 0 8px ${currentColor})` }} />
                    <span className="text-xs text-left uppercase tracking-wider font-semibold relative z-10">Move with<br/>WASD/Arrows</span>
                    <div className="absolute inset-0 opacity-10" style={{ backgroundColor: currentColor }}></div>
                  </div>
                  <div className="flex items-center justify-start gap-4 text-gray-300 bg-white/5 px-4 py-2 rounded-lg border border-white/10 relative overflow-hidden">
                    <Hexagon className="w-6 h-6 shrink-0 relative z-10" style={{ color: currentColor, filter: `drop-shadow(0 0 8px ${currentColor})` }} />
                    <span className="text-xs text-left uppercase tracking-wider font-semibold relative z-10">Eat pulsing<br/>nodes</span>
                    <div className="absolute inset-0 opacity-10" style={{ backgroundColor: currentColor }}></div>
                  </div>
                  <div className="flex items-center justify-start gap-4 text-gray-300 bg-white/5 px-4 py-2 rounded-lg border border-white/10 relative overflow-hidden">
                    <ShieldAlert className="w-6 h-6 shrink-0 relative z-10" style={{ color: currentColor, filter: `drop-shadow(0 0 8px ${currentColor})` }} />
                    <span className="text-xs text-left uppercase tracking-wider font-semibold relative z-10">Avoid walls<br/>and tail</span>
                    <div className="absolute inset-0 opacity-10" style={{ backgroundColor: currentColor }}></div>
                  </div>
                </div>

                <div className="relative mt-2">
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex justify-between w-40 animate-bounce pointer-events-none">
                     <ArrowDownRight className="w-8 h-8 opacity-80" style={{ color: currentColor, filter: `drop-shadow(0 0 8px ${currentColor})` }} />
                     <ArrowDownLeft className="w-8 h-8 opacity-80" style={{ color: currentColor, filter: `drop-shadow(0 0 8px ${currentColor})` }} />
                  </div>
                  <button 
                    onClick={() => { setGameStarted(true); if (!isPlaying) setIsPlaying(true); }}
                    className="px-8 py-3 bg-[#050505] border-2 rounded-full uppercase tracking-widest text-lg font-bold transition-all hover:bg-white/10 hover:scale-105 active:scale-95"
                    style={{ 
                      borderColor: currentColor, 
                      color: currentColor, 
                      boxShadow: `0 0 15px ${currentColor}40, inset 0 0 10px ${currentColor}20`, 
                      textShadow: `0 0 5px ${currentColor}` 
                    }}
                  >
                    Press Space
                  </button>
                </div>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex flex-col items-center justify-center text-center p-6 z-20">
                <AlertTriangle className="w-16 h-16 mb-4 text-red-500 inline-block drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]" />
                <h2 className="text-4xl font-black text-red-500 tracking-tighter mb-2 drop-shadow-[0_0_15px_rgba(239,68,68,0.8)]">
                  SYSTEM FAILURE
                </h2>
                <p className="text-xl mb-8 uppercase tracking-widest text-gray-300">
                  Final Score: <span className="font-bold text-white">{score}</span>
                </p>
                <button 
                  onClick={resetGame}
                  className="group flex flex-col items-center gap-2"
                >
                  <div 
                    className="w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all group-hover:scale-110 group-hover:bg-white/5"
                    style={{ borderColor: currentColor, color: currentColor, boxShadow: `0 0 20px ${currentColor}40` }}
                  >
                    <RefreshCw className="w-6 h-6" />
                  </div>
                  <span className="text-xs uppercase tracking-[0.2em] text-gray-400 mt-2">Space to Reboot</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Music Player Footer */}
        <div 
          className="w-full bg-[#0a0a0a] border rounded-2xl p-4 md:p-6 flex flex-col sm:flex-row items-center gap-6 shadow-2xl transition-colors duration-500"
          style={{ borderColor: `${currentColor}40` }} // 25% opacity border
        >
          {/* Audio Element Hidden */}
          <audio 
            ref={audioRef} 
            src={TRACKS[currentTrack].url} 
            onEnded={handleAudioEnded}
            preload="auto"
            crossOrigin="anonymous"
          />

          {/* Track Info */}
          <div className="flex-1 flex items-center gap-4 w-full">
            {/* Visualizer Mock / Album Art area */}
            <div 
              className="w-14 h-14 md:w-16 md:h-16 rounded-xl flex items-center justify-center overflow-hidden relative shrink-0"
              style={{ backgroundColor: `${currentColor}15` }}
            >
              {isPlaying ? (
                <div className="flex items-end gap-1 w-8 h-8 justify-center">
                  {[1,2,3,4].map((i) => (
                    <div 
                      key={i} 
                      className="w-1.5 rounded-t-sm animate-pulse" 
                      style={{ 
                        backgroundColor: currentColor,
                        height: `${Math.random() * 60 + 40}%`,
                        animationDuration: `${Math.random() * 0.5 + 0.3}s`
                      }} 
                    />
                  ))}
                </div>
              ) : (
                <Volume2 className="w-6 h-6 opacity-50" style={{ color: currentColor }} />
              )}
              {/* Highlighting border */}
              <div className="absolute inset-0 border-2 rounded-xl" style={{ borderColor: `${currentColor}40` }} />
            </div>

            <div className="min-w-0">
              <p className="text-[10px] text-gray-500 uppercase tracking-widest mb-1">Now Playing</p>
              <h3 className="text-sm md:text-base font-bold truncate text-white">{TRACKS[currentTrack].title}</h3>
              <p className="text-xs text-gray-400 truncate mt-0.5">{TRACKS[currentTrack].artist}</p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-4 shrink-0">
            <button 
              onClick={() => skipTrack(false)}
              className="p-3 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/5"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button 
              onClick={togglePlay}
              className="w-14 h-14 rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95"
              style={{ 
                backgroundColor: currentColor,
                color: '#000',
                boxShadow: `0 0 20px ${currentColor}80` 
              }}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-current" />
              ) : (
                <Play className="w-6 h-6 fill-current ml-1" />
              )}
            </button>
            <button 
              onClick={() => skipTrack(true)}
              className="p-3 text-gray-400 hover:text-white transition-colors rounded-full hover:bg-white/5"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
