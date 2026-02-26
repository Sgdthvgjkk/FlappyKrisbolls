/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Trophy, Play, RotateCcw } from 'lucide-react';

// Game Constants
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const BIRD_SIZE = 80; // Reduced size as requested
const GRAVITY = 0.25;
const JUMP_STRENGTH = -6;
const PIPE_WIDTH = 60;
const PIPE_GAP = 200; // Increased vertical gap
const PIPE_SPEED = 3;
const PIPE_SPAWN_RATE = 120; // Increased horizontal distance between pillars

// Placeholder image URL - User should replace this with their actual image URL
// For now, I'll use a high-quality placeholder that fits the "Royal" theme
const BIRD_IMAGE_URL = "https://determined-rose-09dzcf2rdc.edgeone.app/1000067049-removebg-preview.png";

interface Pipe {
  x: number;
  topHeight: number;
  passed: boolean;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAME_OVER'>('START');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  
  // Game State Refs (to avoid closure issues in the loop)
  const birdY = useRef(CANVAS_HEIGHT / 2);
  const birdVelocity = useRef(0);
  const pipes = useRef<Pipe[]>([]);
  const frameCount = useRef(0);
  const gameLoopId = useRef<number | null>(null);
  const birdImage = useRef<HTMLImageElement | null>(null);
  const birdAspectRatio = useRef(1);

  // Initialize Bird Image
  useEffect(() => {
    const img = new Image();
    img.src = BIRD_IMAGE_URL;
    img.onload = () => {
      birdImage.current = img;
      birdAspectRatio.current = img.width / img.height;
    };
  }, []);

  const resetGame = () => {
    birdY.current = CANVAS_HEIGHT / 2;
    birdVelocity.current = 0;
    pipes.current = [];
    frameCount.current = 0;
    setScore(0);
  };

  const startGame = () => {
    resetGame();
    setGameState('PLAYING');
  };

  const jump = () => {
    if (gameState === 'PLAYING') {
      birdVelocity.current = JUMP_STRENGTH;
    } else if (gameState === 'START' || gameState === 'GAME_OVER') {
      startGame();
    }
  };

  // Handle keyboard jump
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  const updateGame = () => {
    if (gameState !== 'PLAYING') return;

    // Update Bird
    birdVelocity.current += GRAVITY;
    birdY.current += birdVelocity.current;

    // Update Pipes
    frameCount.current++;
    if (frameCount.current % PIPE_SPAWN_RATE === 0) {
      const minPipeHeight = 50;
      const maxPipeHeight = CANVAS_HEIGHT - PIPE_GAP - minPipeHeight;
      const topHeight = Math.random() * (maxPipeHeight - minPipeHeight) + minPipeHeight;
      pipes.current.push({ x: CANVAS_WIDTH, topHeight, passed: false });
    }

    pipes.current.forEach(pipe => {
      pipe.x -= PIPE_SPEED;
    });

    // Remove off-screen pipes
    pipes.current = pipes.current.filter(pipe => pipe.x + PIPE_WIDTH > 0);

    // Collision Detection
    // Bird hitbox (slightly smaller than visual size for better feel)
    const birdRect = {
      left: CANVAS_WIDTH / 4 - BIRD_SIZE / 3,
      right: CANVAS_WIDTH / 4 + BIRD_SIZE / 3,
      top: birdY.current - BIRD_SIZE / 3,
      bottom: birdY.current + BIRD_SIZE / 3
    };

    // Ceiling/Floor collision
    if (birdY.current + BIRD_SIZE / 3 > CANVAS_HEIGHT || birdY.current - BIRD_SIZE / 3 < 0) {
      endGame();
    }

    // Pipe collision
    pipes.current.forEach(pipe => {
      if (
        birdRect.right > pipe.x &&
        birdRect.left < pipe.x + PIPE_WIDTH
      ) {
        if (
          birdRect.top < pipe.topHeight ||
          birdRect.bottom > pipe.topHeight + PIPE_GAP
        ) {
          endGame();
        }
      }

      // Score update
      if (!pipe.passed && pipe.x + PIPE_WIDTH < CANVAS_WIDTH / 4) {
        pipe.passed = true;
        setScore(s => s + 1);
      }
    });
  };

  const endGame = () => {
    setGameState('GAME_OVER');
    if (score > highScore) {
      setHighScore(score);
    }
  };

  const draw = (ctx: CanvasRenderingContext2D) => {
    // Clear Canvas
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Background (Simple Gradient)
    const gradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#87CEEB'); // Sky Blue
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Pipes
    ctx.fillStyle = '#2ecc71';
    ctx.strokeStyle = '#27ae60';
    ctx.lineWidth = 2;
    pipes.current.forEach(pipe => {
      // Top Pipe
      ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
      ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
      
      // Bottom Pipe
      const bottomY = pipe.topHeight + PIPE_GAP;
      ctx.fillRect(pipe.x, bottomY, PIPE_WIDTH, CANVAS_HEIGHT - bottomY);
      ctx.strokeRect(pipe.x, bottomY, PIPE_WIDTH, CANVAS_HEIGHT - bottomY);
    });

    // Draw Bird
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 4, birdY.current);
    
    // Rotate bird based on velocity
    const rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, birdVelocity.current * 0.1));
    ctx.rotate(rotation);

    if (birdImage.current) {
      // Draw the image "big" as requested, maintaining aspect ratio
      const drawWidth = birdAspectRatio.current > 1 ? BIRD_SIZE : BIRD_SIZE * birdAspectRatio.current;
      const drawHeight = birdAspectRatio.current > 1 ? BIRD_SIZE / birdAspectRatio.current : BIRD_SIZE;
      
      ctx.drawImage(
        birdImage.current,
        -drawWidth / 2,
        -drawHeight / 2,
        drawWidth,
        drawHeight
      );
    } else {
      // Fallback if image not loaded
      ctx.fillStyle = '#f1c40f';
      ctx.beginPath();
      ctx.arc(0, 0, BIRD_SIZE / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      updateGame();
      draw(ctx);
      gameLoopId.current = requestAnimationFrame(loop);
    };

    gameLoopId.current = requestAnimationFrame(loop);

    return () => {
      if (gameLoopId.current) cancelAnimationFrame(gameLoopId.current);
    };
  }, [gameState]);

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center p-4 font-sans text-white">
      <div className="relative group">
        {/* Game Canvas */}
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onClick={jump}
          className="rounded-2xl shadow-2xl border-4 border-white/10 cursor-pointer bg-white"
          id="game-canvas"
        />

        {/* Score Display */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
          <span className="text-6xl font-black drop-shadow-[0_4px_4px_rgba(0,0,0,0.5)] tracking-tighter">
            {score}
          </span>
          {gameState === 'PLAYING' && (
            <span className="text-xs uppercase tracking-[0.2em] opacity-50 font-bold">
              Current Score
            </span>
          )}
        </div>

        {/* Start Screen Overlay */}
        {gameState === 'START' && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-8 text-center">
            <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center mb-6 border border-white/20">
              <Play className="w-10 h-10 fill-white" />
            </div>
            <h1 className="text-4xl font-black mb-2 tracking-tight">ROYAL FLIGHT</h1>
            <p className="text-white/60 mb-8 max-w-[240px]">
              Tap to jump and navigate through the obstacles.
            </p>
            <button
              onClick={startGame}
              className="px-8 py-4 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform active:scale-95"
            >
              START GAME
            </button>
          </div>
        )}

        {/* Game Over Overlay */}
        {gameState === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-black/95 backdrop-blur-xl rounded-2xl flex flex-col items-center justify-center p-4 text-center animate-in fade-in zoom-in duration-500">
            {/* ScreenPal Video - Main Focus */}
            <div className="w-full h-full absolute inset-0 rounded-2xl overflow-hidden">
              <iframe
                src="https://go.screenpal.com/player/cOnOf9n0Nrz?width=100%&height=100%&ff=1&autoplay=1&muted=1"
                width="100%"
                height="100%"
                frameBorder="0"
                allowFullScreen
                allow="autoplay"
                title="Game Over Video"
                className="opacity-60"
              ></iframe>
            </div>

            {/* Overlay Content on top of video */}
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex items-center gap-3 mb-4">
                <Trophy className="w-8 h-8 text-yellow-500 drop-shadow-lg" />
                <h2 className="text-4xl font-black text-yellow-500 uppercase tracking-tighter drop-shadow-lg">Game Over</h2>
              </div>

              <div className="bg-black/40 backdrop-blur-md rounded-3xl p-6 border border-white/10 flex gap-12 mb-8">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-[0.3em] text-white/50 mb-1">Score</span>
                  <span className="text-5xl font-black">{score}</span>
                </div>
                <div className="w-px bg-white/20" />
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase tracking-[0.3em] text-white/50 mb-1">Best</span>
                  <span className="text-5xl font-black">{highScore}</span>
                </div>
              </div>

              <button
                onClick={startGame}
                className="flex items-center gap-3 px-10 py-5 bg-white text-black font-black rounded-full hover:scale-105 transition-all active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.3)]"
              >
                <RotateCcw className="w-6 h-6" />
                PLAY AGAIN
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col items-center gap-2 opacity-40">
        <p className="text-sm font-medium">Use SPACE or CLICK to jump</p>
        <div className="flex gap-4">
          <div className="w-2 h-2 rounded-full bg-white" />
          <div className="w-2 h-2 rounded-full bg-white" />
          <div className="w-2 h-2 rounded-full bg-white" />
        </div>
      </div>
    </div>
  );
}

