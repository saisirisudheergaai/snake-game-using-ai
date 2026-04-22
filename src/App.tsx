import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 120;

const DATA_STREAMS = [
  { id: 1, title: 'MEM_ADDR: 0x00F1', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'MEM_ADDR: 0x00F2', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'MEM_ADDR: 0x00F3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

type Point = { x: number; y: number };

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const directionRef = useRef<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);

  // Music Player State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);

  const currentTrack = DATA_STREAMS[currentTrackIndex];

  // Random Food Generator
  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      const collision = currentSnake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      );
      if (!collision) break;
    }
    return newFood;
  }, []);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling with arrows
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' && !gameOver) {
        setIsPaused((p) => !p);
        return;
      }

      const { x, y } = directionRef.current;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
      setDirection(directionRef.current);
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver]);

  // Game Loop
  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y,
        };

        // Check Wall Collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          handleGameOver();
          return prevSnake;
        }

        // Check Self Collision
        if (
          prevSnake.some(
            (segment) => segment.x === newHead.x && segment.y === newHead.y
          )
        ) {
          handleGameOver();
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        return newSnake;
      });
    };

    const speed = Math.max(50, INITIAL_SPEED - Math.floor(score / 50) * 5); // Speed up slightly as score increases
    const intervalId = setInterval(moveSnake, speed);
    return () => clearInterval(intervalId);
  }, [gameOver, isPaused, food, generateFood, score]);

  const handleGameOver = () => {
    setGameOver(true);
    setHighScore((prev) => Math.max(prev, score));
  };

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsPaused(false);
    setFood(generateFood(INITIAL_SNAKE));
  };

  // Audio Control Methods
  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch((err) => console.log('Audio play failed:', err));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const skipForward = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % DATA_STREAMS.length);
    setIsPlaying(true);
  };

  const skipBackward = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + DATA_STREAMS.length) % DATA_STREAMS.length);
    setIsPlaying(true);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
    }
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isPlaying) {
        audioRef.current.play().catch((err) => console.log('Audio play failed:', err));
      }
    }
  }, [currentTrackIndex, isPlaying]); // Removed volume dependency to avoid re-triggering play

  const handleAudioEnded = () => {
    skipForward();
  };

  const volBars = Math.floor(volume * 10);
  const volString = '[' + '#'.repeat(volBars) + '-'.repeat(10 - volBars) + ']';

  return (
    <div className="min-h-screen bg-black text-[#0ff] font-['VT323'] selection:bg-[#f0f] selection:text-black flex flex-col items-center justify-center p-4 sm:p-8 relative overflow-hidden screen-tear">
      <div className="static-noise" />
      <div className="scanlines" />
      
      <div className="absolute top-4 left-4 text-xs text-[#0ff]/50 animate-pulse hidden sm:block font-mono tracking-widest pointer-events-none z-0">
        MEM_ADDR: 0x00A1F<br/>
        BUFFER: OVERFLOW<br/>
        NO_SIGNAL
      </div>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="z-10 w-full max-w-5xl flex flex-col gap-8 uppercase tracking-widest"
      >
        <header className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 relative box-glitch bg-black p-4 border-2 border-[#f0f]">
          <div className="flex flex-col gap-2">
            <h1 className="text-4xl sm:text-5xl font-bold bg-black text-[#0ff] drop-shadow-[2px_2px_0px_#f0f] glitch-custom-text cyan-glitch" data-text="SYS.SNAKE_PROTOCOL">
              SYS.SNAKE_PROTOCOL
            </h1>
            <p className="text-[#f0f] text-sm tracking-[0.3em] mix-blend-screen">
              {'>'} STATUS: UPLINK_ESTABLISHED
            </p>
          </div>
          
          <div className="flex items-center gap-6 bg-black px-6 py-4 border-2 border-[#0ff] relative overflow-hidden group">
            <div className="absolute inset-0 bg-[#0ff]/5 opacity-0 group-hover:opacity-100 transition-opacity" />
            <div className="flex flex-col items-end">
              <span className="text-gray-400 text-xs font-mono uppercase mb-1 tracking-[0.2em]">{'>'} SCORE</span>
              <div 
                className="glitch-custom-text cyan-glitch text-[#0ff] drop-shadow-[0_0_12px_rgba(0,255,255,0.8)]"
                data-text={score.toString().padStart(4, '0')}
              >
                {score.toString().padStart(4, '0')}
              </div>
            </div>
            <div className="h-10 w-0.5 bg-[#f0f]" />
            <div className="flex flex-col items-start">
              <span className="text-gray-400 text-xs font-mono uppercase flex items-center gap-1 mb-1 tracking-[0.2em]">
                {'>'} MAX_OVERRIDE
              </span>
              <div 
                className="glitch-custom-text fuchsia-glitch text-[#f0f] drop-shadow-[0_0_12px_rgba(255,0,255,0.8)]"
                data-text={highScore.toString().padStart(4, '0')}
              >
                {highScore.toString().padStart(4, '0')}
              </div>
            </div>
          </div>
        </header>

        <div className="flex flex-col lg:flex-row gap-8 items-start justify-center">
          {/* Game Section */}
          <div className="flex-1 w-full flex flex-col items-center justify-center bg-black p-6 border-2 border-[#0ff] box-glitch relative group">
            <div className="w-full border-b-2 border-[#0ff] pb-2 mb-4 flex justify-between">
                <span>{'>'} EXEC: SNAKE.EXE</span>
                <span className="animate-pulse">_</span>
            </div>
            
            <div className="relative">
              {/* Game Grid Box */}
              <div 
                className="relative bg-black border-2 border-[#f0f] overflow-hidden"
                style={{ 
                  width: 'min(100vw - 48px, 400px)', 
                  height: 'min(100vw - 48px, 400px)',
                }}
              >
                {/* Grid Overlay for aesthetic */}
                <div 
                  className="absolute inset-0 opacity-40 pointer-events-none mix-blend-screen"
                  style={{
                    backgroundImage: 'linear-gradient(rgba(0,255,255,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,255,0.4) 1px, transparent 1px)',
                    backgroundSize: `${100 / GRID_SIZE}% ${100 / GRID_SIZE}%`
                  }}
                />

                {/* Food */}
                <div
                  className="absolute bg-[#f0f] shadow-[0_0_10px_#f0f] animate-ping"
                  style={{
                    width: `${100 / GRID_SIZE}%`,
                    height: `${100 / GRID_SIZE}%`,
                    left: `${(food.x / GRID_SIZE) * 100}%`,
                    top: `${(food.y / GRID_SIZE) * 100}%`,
                  }}
                />

                {/* Snake */}
                {snake.map((segment, index) => {
                  const isHead = index === 0;
                  return (
                    <div
                      key={`${segment.x}-${segment.y}-${index}`}
                      className={`absolute flex items-center justify-center ${isHead ? 'bg-[#0ff] z-10 border-2 border-[#f0f] shadow-[0_0_10px_#0ff]' : 'bg-transparent border border-[#0ff]/50'}`}
                      style={{
                        width: `${100 / GRID_SIZE}%`,
                        height: `${100 / GRID_SIZE}%`,
                        left: `${(segment.x / GRID_SIZE) * 100}%`,
                        top: `${(segment.y / GRID_SIZE) * 100}%`,
                      }}
                    >
                      {!isHead && <div className="absolute inset-[2px] bg-[#0ff]/50" />}
                      {isHead && (
                        <div className="absolute inset-0 flex items-center justify-center">
                            {/* Simple pixel eyes */}
                            <div className="flex gap-[1px] p-[1px]">
                                {[1,-1].includes(directionRef.current.y) ? (
                                    <>
                                        <div className="w-[30%] h-[30%] bg-black"/>
                                        <div className="w-[30%] h-[30%] bg-black"/>
                                    </>
                                ) : (
                                    <div className="flex flex-col gap-[1px]">
                                        <div className="w-[30%] h-[30%] bg-black"/>
                                        <div className="w-[30%] h-[30%] bg-black"/>
                                    </div>
                                )}
                            </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Overlays */}
              {gameOver && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 border-4 border border-[#f0f]">
                  <div className="text-6xl text-[#f0f] font-bold mb-4 animate-ping drop-shadow-[0_0_15px_#f0f]">[FATAL_ERR]</div>
                  <div className="text-4xl font-bold text-[#0ff] mb-2 glitch-custom-text cyan-glitch" data-text="0xDEADBEEF">0xDEADBEEF</div>
                  <p className="text-[#f0f] mb-6 animate-pulse">SCORE_SYS: {score}</p>
                  <button
                    onClick={resetGame}
                    className="px-6 py-2 border-2 border-[#0ff] bg-[#0ff]/10 hover:bg-[#0ff] text-[#0ff] hover:text-black font-bold uppercase transition-colors"
                  >
                    {'>'} REBOOT_SEQ
                  </button>
                </div>
              )}

              {isPaused && !gameOver && (
                <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20 border-2 border-[#0ff]">
                  <div className="flex flex-col items-center animate-pulse">
                    <div className="text-6xl mb-4 text-[#0ff]">||</div>
                    <div className="text-4xl font-bold text-[#f0f] glitch-custom-text fuchsia-glitch" data-text="SYS_PAUSE">SYS_PAUSE</div>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 text-center text-[#0ff]/70 text-sm tracking-widest w-full bg-black border border-[#0ff] p-2">
              <span className="block">{'>'} IO: WASD | ARROWS</span>
              <span className="block mt-1">{'>'} HALT: SPACEBAR</span>
            </div>
          </div>

          {/* Music Player Section */}
          <div className="w-full lg:w-80 flex flex-col items-center bg-black p-6 border-2 border-[#f0f] box-glitch relative self-start">
            <div className="w-full border-b-2 border-[#f0f] pb-2 mb-4 flex justify-between text-[#f0f]">
                <span>{'>'} AUDIO.SYS</span>
                <span className="animate-pulse">_</span>
            </div>

            <audio 
              ref={audioRef} 
              src={currentTrack.url}
              onEnded={handleAudioEnded}
              preload="metadata"
            />
            
            {/* Visualizer mock */}
            <div className="w-full bg-black border-2 border-[#0ff] h-32 mb-8 relative flex items-end justify-center gap-1 p-2 overflow-hidden group">
              <div 
                className={`absolute inset-0 opacity-20 pointer-events-none mix-blend-screen transition-opacity ${isPlaying ? 'opacity-50' : ''}`}
                style={{
                  backgroundImage: 'radial-gradient(circle at center, rgba(255,0,255,0.3) 0%, transparent 60%)'
                }}
              />
              
              {/* Pseudo-visualizer bars */}
              {[...Array(12)].map((_, i) => (
                <motion.div
                  key={i}
                  className="flex-1 bg-[#0ff] border border-[#f0f] shadow-[0_0_5px_#0ff] max-w-[20px]"
                  animate={{
                    height: isPlaying ? ['10%', '90%', '30%', '80%', '10%'] : '5%',
                  }}
                  transition={{
                    duration: 0.5 + Math.random() * 0.5,
                    repeat: Infinity,
                    repeatType: "mirror",
                    ease: "linear",
                    delay: i * 0.05,
                  }}
                />
              ))}
            </div>

            <div className="w-full text-center px-2 mb-6 border-2 border-[#f0f] p-2 bg-black">
              <h3 className="font-bold text-xl text-[#0ff] truncate" title={currentTrack.title}>
                {currentTrack.title}
              </h3>
              <p className="text-[#f0f] mt-1 track-info">TRK_{currentTrackIndex + 1}/{DATA_STREAMS.length}</p>
            </div>

            <div className="w-full flex items-center justify-center gap-4 mb-6">
              <button 
                onClick={skipBackward}
                className="px-4 py-2 border-2 border-[#0ff] bg-black text-[#0ff] hover:bg-[#0ff] hover:text-black transition-colors"
                title="PREV"
              >
                [ {'<<'} ]
              </button>
              
              <button 
                onClick={togglePlay}
                className="px-5 py-2 border-2 border-[#f0f] bg-[#f0f]/10 text-[#f0f] hover:bg-[#f0f] hover:text-black transition-colors min-w-[100px]"
                title="PLAY/PAUSE"
              >
                {isPlaying ? '[ || ]' : '[ > ]'}
              </button>

              <button 
                onClick={skipForward}
                className="px-4 py-2 border-2 border-[#0ff] bg-black text-[#0ff] hover:bg-[#0ff] hover:text-black transition-colors"
                title="NEXT"
              >
                [ {'>>'} ]
              </button>
            </div>

            {/* Volume Control */}
            <div className="w-full flex flex-col items-start gap-2 px-4 py-3 border-2 border-[#0ff] bg-black">
              <div className="flex justify-between w-full text-sm">
                <span className="text-[#0ff]">{'>'} VOL_OUTPUT</span>
                <span className="text-[#f0f] font-bold">{volString}</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05" 
                value={volume}
                onChange={handleVolumeChange}
                className="w-full cursor-pointer"
              />
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
