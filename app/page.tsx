"use client"

import { useEffect, useRef, useState } from 'react'
import type { TrumpCard } from './TRCtypes'
import './globals.css'
import { socket } from '@/lib/socket';

type RoundStart = {
  round: number;
  playerIndex: 0 | 1;
  myCard: TrumpCard;
  isMyTurn: boolean;
  myScore: number;
  opponentScore: number;
};

type RoundResult = {
  stat: string;
  playerIndex: 0 | 1;
  p1Card: TrumpCard;
  p2Card: TrumpCard;
  round: number;
  roundWinner: 'P1' | 'P2' | 'TIE';
  myScore: number;
  opponentScore: number;
};

type PlayerWinner = 'P1' | 'P2' | 'TIE';


function playSound(type: 'win' | 'lose' | 'tie' | 'next') {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  const now = ctx.currentTime;

  if (type === 'win') {
    // Cheerful ascending chime
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now);       // C5
    osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
    osc.frequency.setValueAtTime(783.99, now + 0.2); // G5
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
    osc.start(now);
    osc.stop(now + 0.45);
  } else if (type === 'lose') {
    // Low descending buzz
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.linearRampToValueAtTime(110, now + 0.35);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    osc.start(now);
    osc.stop(now + 0.4);
  } else if (type === 'tie') {
    // Neutral double beep
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.25);
  } else if (type === 'next') {
    // Quick card flip/whoosh pop
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
  }
}

export default function page() {


  const [cardType, setCardType] = useState('wwe');
  const [roomId, setRoomId] = useState('');
  const [roundStart, setRoundStart] = useState<RoundStart | null>(null);

  const [isJoin, setJoin] = useState(false)
  const [roomID, setroomId] = useState('')

  const [result, setResult] = useState<RoundResult | null>(null);

  const [myScore, setMyScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);

  const [winner, setWinner] = useState<PlayerWinner | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const inputRef = useRef<HTMLInputElement | null>(null);

  function joinRoom() {
    setJoin(true)
  }

  function sendStat(stat: string) {
    socket.emit('play_stat', { roomId, stat });
  }

  console.log(cardType)
  console.log(winner)
  useEffect(() => {
    if (isJoin) inputRef.current?.focus();
  }, [isJoin]);

  useEffect(() => {
    const handleRoomCreated = ({ roomId }: { roomId: string }) => {
      console.log('Room created:', roomId);
      setRoomId(roomId);
      setErrorMessage('');
    };
    const handleRoundStart = (data: RoundStart) => {
      setRoundStart(data);
      setResult(null);
      setMyScore(data.myScore);
      setOpponentScore(data.opponentScore);
      console.log(data);
    };
    const handleRoundResult = (result: RoundResult) => {
      console.log('Round result:', result);
      setResult(result);
      setMyScore(result.myScore);
      setOpponentScore(result.opponentScore);
    };
    const handleGameOver = (data: { winner: PlayerWinner }) => {
      console.log('Game over:', data);
      setWinner(data.winner);
    };
    const handleError = (message: string) => setErrorMessage(message);
    const handleConnectionError = (error: Error) => setErrorMessage(error.message);

    socket.on('room_created', handleRoomCreated);
    socket.on('round_start', handleRoundStart);
    socket.on('round_result', handleRoundResult);
    socket.on('game_over', handleGameOver);
    socket.on('error_msg', handleError);
    socket.on('connect_error', handleConnectionError);
    socket.connect();

    return () => {
      socket.off('room_created', handleRoomCreated);
      socket.off('round_start', handleRoundStart);
      socket.off('round_result', handleRoundResult);
      socket.off('game_over', handleGameOver);
      socket.off('error_msg', handleError);
      socket.off('connect_error', handleConnectionError);
      socket.disconnect();
    };
  }, []);

  const playerIndex = result?.playerIndex ?? roundStart?.playerIndex;
  const winnerName = (player: Exclude<PlayerWinner, 'TIE'>) => {
    if (playerIndex === undefined) return null;
    return playerIndex === (player === 'P1' ? 0 : 1) ? 'You' : 'Opponent';
  };
  const myCard = result ? result.playerIndex === 0 ? result.p1Card : result.p2Card : roundStart?.myCard;
  const opponentCard = result ? result.playerIndex === 0 ? result.p2Card : result.p1Card : null;
  const types = Object.entries(myCard ?? {})
    .filter(([key, value]) => key !== '__v' && typeof value === 'number' && Number.isFinite(value))
    .map(([key]) => key);

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1e3a2a_0%,_#0f1b15_42%,_#070d0a_100%)] px-4 py-8 text-slate-100 sm:px-6 sm:py-12">

      <div className="mx-auto w-full max-w-5xl">
        <h1 className="mb-8 text-center text-4xl font-black tracking-tight text-white sm:mb-10 sm:text-5xl">
          Trump<span className="text-red-600">Cards</span>
        </h1>
        {roomId &&
          <div className='flex absolute  top-[1rem] right-0 flex-col mx-4'>
            <strong>Your room ID: {roomId}</strong>
          </div>}
        <div className="mb-2 flex flex-col items-center justify-center gap-2 sm:flex-row sm:gap-4">
          <select className='bg-slate-800 w-1/2 rounded-lg px-3 py-2' onChange={(e) => setCardType(e.target.value)} name="cards" id="cards-select" value={cardType}>
            <option value="animals">Animals</option>
            <option value="ben10">Ben-Aliens</option>
            <option value="rangers">Power-Rangers</option>
            <option value="wwe">WWE</option>
          </select>

          <button
            className='bg-emerald-600 w-1/2 px-3 py-2 rounded-lg'
            onClick={() => socket.emit('create_room', { category: cardType })}>
            Create Room
          </button>
          {errorMessage && <p className="my-2 text-sm text-red-300" role="alert">{errorMessage}</p>}

          {isJoin &&
            <input
              type="text"
              ref={inputRef}
              placeholder='Enter invitation code here...'
              className='bg-slate-800 w-1/2 m-2 rounded-lg p-1'
              onChange={(e) => setroomId(e.target.value)}
            />}

          {!isJoin ? (<button
            className='bg-emerald-600 w-1/2 px-3 py-2 rounded-lg'
            onClick={() => joinRoom()}>
            Join Room
          </button>) : (<button
            className='bg-emerald-600 w-1/2 px-3 py-2 rounded-lg'
            onClick={() => {
              setRoomId(roomID);
              socket.emit('join_room', { roomId: roomID });
            }}>
            Confirm Join
          </button>)}
        </div>

        <div className="mx-auto mb-8 grid max-w-2xl grid-cols-3 gap-2 sm:mb-10 sm:gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            Round <span id="round-num" className="mt-1 block text-2xl font-extrabold text-white">{roundStart?.round ?? 1}</span>
            <span className="text-slate-500">of 5</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            You <span id="p1-score" className="mt-1 block text-2xl font-extrabold text-white">{myScore}</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            Opponent <span id="p2-score" className="mt-1 block text-2xl font-extrabold text-white">{opponentScore}</span>
          </div>
        </div>

        <div className="mx-auto mb-8 max-w-2xl text-center text-sm font-semibold text-slate-400 sm:mb-10 sm:text-base">
          {!roundStart ?
            <h3 className="text-center text-lg font-bold text-lime-200">
              Create a room to play!
            </h3>
            : (<h3 className="text-center text-lg font-bold text-lime-200">
              {roundStart?.isMyTurn ? 'Your turn' : "Opponent's turn"}
            </h3>)}
        </div>


        <div className="mt-7 min-h-7 text-center text-lg font-bold text-lime-200" id="status-msg" aria-live="polite">
          {winner
            ? winner === 'TIE' ? "It's a tie!" : winnerName(winner) ? `${winnerName(winner)} won the match!` : ''
            : result
              ? result.roundWinner === 'TIE' ? "Round tied!" : winnerName(result.roundWinner) ? `${winnerName(result.roundWinner)} won this round!` : ''
              : ''}
        </div>

        <div className="grid grid-cols-2 gap-2 md:grid-cols-2">
          {/* Player Card */}
          <div className="rounded-3xl border border-lime-200/15 bg-gradient-to-br from-emerald-900/40 via-slate-900/95 to-slate-950/95 p-5 shadow-2xl shadow-black/30 sm:p-7">

            <h2 id="p1-name" className="mb-5 text-center text-2xl font-extrabold text-lime-300">You</h2>
            <div id="p1-stats">
              <ul className="grid gap-1.5">
                <li className="mb-2 text-center text-sm font-bold text-white">{myCard?.name ?? 'Hidden Card'}</li>
                {types.map(stat => (
                  <li key={stat}>
                    <button
                      onClick={() => sendStat(stat)}
                      className="flex min-h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-slate-950/35 px-4 py-3 text-left transition hover:border-lime-300/40 hover:bg-emerald-900/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span className="text-xs font-bold tracking-widest text-slate-400">{stat.toUpperCase()}</span>
                      <strong className="text-white">{myCard?.[stat] ?? '??'}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-800/80 via-slate-900/95 to-slate-950/95 p-5 shadow-2xl shadow-black/30 sm:p-7">

            {/* Computer Card */}
            <h2 id="p2-name" className="mb-5 text-center text-2xl font-extrabold text-sky-300">Opponent</h2>
            <div id="p2-stats">
              <h3 className="mb-3 text-center text-sm font-bold text-white">
                {opponentCard?.name ?? 'Hidden card'}
              </h3>
              <ul className="grid gap-1.5">
                {types.map(stat => (
                  <li key={stat} className="flex min-h-12 items-center justify-between rounded-xl border border-white/10 bg-slate-950/35 px-4 py-3">
                    <span className="text-xs font-bold tracking-widest text-slate-400">{stat.toUpperCase()}</span>
                    <strong className="text-white">{opponentCard?.[stat] ?? '??'}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>

  )
}

