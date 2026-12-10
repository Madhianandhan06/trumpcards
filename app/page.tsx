"use client"

import { useEffect, useRef, useState } from 'react'
import type { TrumpCard } from './TRCtypes'
import './globals.css'
import { socket } from '@/lib/socket';

type RoundStart = {
  round: number;
  roundOcc?: number;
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

export default function Page() {


  const [cardType, setCardType] = useState('wwe');
  const [round, setRound] = useState(5);
  const [roomId, setRoomId] = useState('');
  const [roundStart, setRoundStart] = useState<RoundStart | null>(null);

  const [isJoin, setJoin] = useState(false)
  const [roomID, setroomId] = useState('')

  const [result, setResult] = useState<RoundResult | null>(null);

  const [myScore, setMyScore] = useState(0);
  const [opponentScore, setOpponentScore] = useState(0);

  const [winner, setWinner] = useState<PlayerWinner | null>(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [rematchReadyCount, setRematchReadyCount] = useState(0);
  const [rematchRequested, setRematchRequested] = useState(false);
  const [rematchRequester, setRematchRequester] = useState<0 | 1 | null>(null);
  const [acceptRematchAvailable, setAcceptRematchAvailable] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  function joinRoom() {
    setJoin(true)
  }

  function sendStat(stat: string) {
    socket.emit('play_stat', { roomId, stat });
  }

  function toggleSound() {
    setSoundEnabled((current) => {
      const next = !current;
      window.localStorage.setItem('trumpcards-sound', next ? 'on' : 'off');
      return next;
    });
  }

  function requestRematch() {
    setRematchRequested(true);
    socket.emit('request_rematch', { roomId });
  }

  console.log(cardType)
  console.log(winner)

  useEffect(() => {
    if (isJoin) inputRef.current?.focus();
  }, [isJoin]);

  useEffect(() => {
    setSoundEnabled(window.localStorage.getItem('trumpcards-sound') !== 'off');
  }, []);

  useEffect(() => {
    const handleRoomCreated = ({ roomId, roundOcc }: { roomId: string; roundOcc: number }) => {
      console.log('Room created:', roomId);
      setRoomId(roomId);
      setRound(roundOcc);
      setErrorMessage('');
      setWinner(null);
      setRematchReadyCount(0);
      setRematchRequested(false);
      setRematchRequester(null);
    };
    const handleRoundStart = (data: RoundStart) => {
      setRoundStart(data);
      if (typeof data.roundOcc === 'number' && Number.isInteger(data.roundOcc) && data.roundOcc > 0) {
        setRound(data.roundOcc);
      }
      setResult(null);
      setMyScore(data.myScore);
      setOpponentScore(data.opponentScore);
      setWinner(null);
      setRematchReadyCount(0);
      setRematchRequested(false);
      setRematchRequester(null);
      if (window.localStorage.getItem('trumpcards-sound') !== 'off') playSound('next');
      console.log(data);
    };
    const handleRoundResult = (result: RoundResult) => {
      console.log('Round result:', result);
      setResult(result);
      setMyScore(result.myScore);
      setOpponentScore(result.opponentScore);
      if (window.localStorage.getItem('trumpcards-sound') !== 'off') {
        const iWon = result.roundWinner === 'TIE'
          ? false
          : result.roundWinner === 'P1'
            ? result.playerIndex === 0
            : result.playerIndex === 1;
        playSound(result.roundWinner === 'TIE'
          ? 'tie'
          : iWon
            ? 'win'
            : 'lose');
      }
    };
    const handleGameOver = (data: { winner: PlayerWinner }) => {
      console.log('Game over:', data);
      setWinner(data.winner);
    };
    const handleError = (message: string) => setErrorMessage(message);
    const handleConnectionError = (error: Error) => setErrorMessage(error.message);
    const handleRematchStatus = ({ readyCount, requesterIndex }: {
      readyCount: number;
      requesterIndex?: number;
    }) => {
      setRematchReadyCount(readyCount);
      setRematchRequester(requesterIndex === 0 || requesterIndex === 1 ? requesterIndex : null);
    };

    socket.on('room_created', handleRoomCreated);
    socket.on('round_start', handleRoundStart);
    socket.on('round_result', handleRoundResult);
    socket.on('game_over', handleGameOver);
    socket.on('error_msg', handleError);
    socket.on('connect_error', handleConnectionError);
    socket.on('rematch_status', handleRematchStatus);
    socket.connect();

    return () => {
      socket.off('room_created', handleRoomCreated);
      socket.off('round_start', handleRoundStart);
      socket.off('round_result', handleRoundResult);
      socket.off('game_over', handleGameOver);
      socket.off('error_msg', handleError);
      socket.off('connect_error', handleConnectionError);
      socket.off('rematch_status', handleRematchStatus);
      socket.disconnect();
    };
  }, []);

  const playerIndex = result?.playerIndex ?? roundStart?.playerIndex;

  useEffect(() => {
    if (
      rematchRequester === null ||
      rematchRequester === roundStart?.playerIndex ||
      rematchReadyCount !== 1
    ) {
      setAcceptRematchAvailable(false);
      return;
    }

    setAcceptRematchAvailable(true);
    const timeout = window.setTimeout(() => setAcceptRematchAvailable(false), 5000);
    return () => window.clearTimeout(timeout);
  }, [rematchReadyCount, rematchRequester, roundStart?.playerIndex]);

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
    <main className="min-h-screen overflow-x-hidden bg-[radial-gradient(ellipse_at_top,_#1e3a2a_0%,_#0f1b15_42%,_#070d0a_100%)] px-3 py-6 text-slate-100 sm:px-6 sm:py-10">

      <div className="relative mx-auto w-full max-w-5xl">
        <header className="mb-6 flex flex-col items-center gap-3 sm:mb-8">
          <h1 className="text-center text-4xl font-black tracking-tight text-white sm:text-5xl">
            Trump<span className="text-red-600">Cards</span>
          </h1>
          <button
            type="button"
            aria-pressed={soundEnabled}
            onClick={toggleSound}
            className="rounded-full border border-white/10 bg-slate-900/70 px-3 py-2 text-sm font-bold text-slate-300 transition hover:border-lime-300/40 hover:text-white sm:absolute sm:left-0 sm:top-1"
          >
            {soundEnabled ? 'Sound: On' : 'Sound: Off'}
          </button>
          {roomId &&
            <div className="rounded-full border border-lime-300/20 bg-lime-300/10 px-4 py-2 text-sm sm:absolute sm:right-0 sm:top-1">
              <span className="text-slate-400">Room ID:</span>{' '}
              <strong className="ml-1 font-mono tracking-wider text-lime-300">{roomId}</strong>
            </div>}
        </header>
        <div className="mb-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:gap-4">
          <label className="rounded-xl border border-white/10 bg-slate-900/70 p-1.5" htmlFor="cards-select">
            <span className="sr-only">Card category</span>
            <select
              className="h-12 w-full rounded-lg border border-white/10 bg-slate-800 px-3 font-semibold text-white outline-none transition focus:border-lime-300/60 focus:ring-2 focus:ring-lime-300/20"
              onChange={(e) => setCardType(e.target.value)}
              name="cards"
              id="cards-select"
              value={cardType}
            >
              <option value="animals">Animals</option>
              <option value="ben10">Ben-Aliens</option>
              <option value="rangers">Power-Rangers</option>
              <option value="wwe">WWE</option>
            </select>
          </label>

          <div className="flex h-full items-center gap-1 rounded-xl border border-white/10 bg-slate-900/70 p-1.5">
            <span className="px-2 text-sm font-bold text-slate-300">Rounds</span>
            {[25, 35, 50].map((roundCount) => (
              <button
                key={roundCount}
                type="button"
                aria-pressed={round === roundCount}
                className={`h-12 flex-1 rounded-lg px-3 text-sm font-black transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 ${round === roundCount
                  ? 'bg-lime-300 text-slate-950 shadow-lg shadow-lime-300/10'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                onClick={() => setRound(roundCount)}
              >
                {roundCount}
              </button>
            ))}
          </div>
          <div className="mb-2 flex flex-wrap items-stretch justify-center gap-2 sm:col-span-2 sm:gap-3 lg:col-span-1 lg:flex-nowrap lg:justify-start">
            <button
              type="button"
              disabled={!round || round <= 0}
              className="h-12 min-w-32 flex-1 rounded-xl bg-emerald-600 px-4 text-sm font-black text-white shadow-lg shadow-emerald-950/40 transition hover:bg-emerald-500 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
              onClick={() =>
                socket.emit('create_room', {
                  category: cardType,
                  roundOcc: round ?? 5
                })
              }
            >
              Create Room
            </button>
            {isJoin &&
              <input
                type="text"
                ref={inputRef}
                placeholder="Enter invitation code..."
                className="h-12 w-full rounded-xl border border-white/10 bg-slate-900 px-4 text-center font-semibold text-white outline-none placeholder:text-slate-500 focus:border-lime-300/60 focus:ring-2 focus:ring-lime-300/20 lg:w-44"
                onChange={(e) => setroomId(e.target.value)}
              />}

            <button
              type="button"
              className={`${isJoin ? 'w-full lg:w-40' : 'w-full'} h-12 rounded-xl border border-emerald-400/30 bg-emerald-950/60 px-4 text-sm font-black text-emerald-300 transition hover:border-emerald-300/60 hover:bg-emerald-900/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 lg:w-32`}
              onClick={() => {
                if (isJoin) {
                  setRoomId(roomID);
                  socket.emit('join_room', { roomId: roomID });
                } else {
                  joinRoom();
                }
              }}
            >
              {isJoin ? 'Confirm Join' : 'Join Room'}
            </button>
          </div>
        </div>

        {errorMessage && <p className="mb-3 text-center text-sm font-semibold text-red-300" role="alert">{errorMessage}</p>}


        <div className="mx-auto mb-8 grid max-w-2xl grid-cols-3 gap-2 sm:mb-10 sm:gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            Round <span id="round-num" className="mt-1 block text-2xl font-extrabold text-white">{roundStart?.round ?? 0}</span>
            <span className="text-slate-500">of {round ?? roundStart?.roundOcc ?? 0}</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            You <span id="p1-score" className="mt-1 block text-2xl font-extrabold text-white">{myScore}</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            Opponent <span id="p2-score" className="mt-1 block text-2xl font-extrabold text-white">{opponentScore}</span>
          </div>
        </div>

        <div className="mx-auto mb-8 max-w-2xl text-center text-sm font-semibold text-slate-400 sm:mb-10 sm:text-base">
          {winner ? (
            <h3 className="text-center text-lg font-bold text-lime-200">
              {winner === 'TIE' ? "It's a tie!" : winnerName(winner) ? `${winnerName(winner)} won the match!` : ''}
            </h3>
          ) : !roundStart ? (
            <h3 className="text-center text-lg font-bold text-lime-200">
              Create a room to play!
            </h3>
          ) : (
            <h3 className="text-center text-lg font-bold text-lime-200">
              {roundStart.isMyTurn ? 'Your turn' : "Opponent's turn"}
            </h3>
          )}
        </div>

        {winner && (
          <div className="mx-auto mt-3 flex max-w-sm flex-col items-center gap-2">
            <button
              type="button"
              onClick={requestRematch}
              disabled={rematchRequested}
              className="h-11 w-full mb-4 rounded-xl bg-lime-300 px-5 text-sm font-black text-slate-950 transition hover:bg-lime-200 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {rematchRequested
                ? 'Waiting for opponent...'
                : acceptRematchAvailable ? 'Accept' : 'Rematch'}
            </button>
            {(rematchReadyCount > 0 || rematchRequested) && (
              <span className="text-xs mb-2 font-semibold text-slate-400" aria-live="polite">
                {rematchRequester === null
                  ? rematchRequested
                    ? 'Rematch request sent. Waiting for opponent...'
                    : 'Rematch request received. Restart the game server to identify the sender.'
                  : rematchRequester === roundStart?.playerIndex
                    ? 'Rematch request sent. Waiting for opponent...'
                    : `Player ${rematchRequester + 1} sent you a rematch request`}
              </span>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-3">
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
                      disabled={!roundStart?.isMyTurn || Boolean(result)}
                      className="group flex min-h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-slate-950/35 px-4 py-3 text-left shadow-sm transition hover:-translate-y-px hover:border-lime-300/50 hover:bg-emerald-900/40 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span className="text-xs font-bold tracking-widest text-slate-400 group-hover:text-lime-200">{stat.toUpperCase()}</span>
                      <strong className="rounded-lg border border-white/10 bg-black/20 px-2.5 py-1 text-sm text-white">{myCard?.[stat] ?? '??'}</strong>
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

