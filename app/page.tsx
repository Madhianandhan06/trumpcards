"use client"

import React, { useEffect, useState } from 'react'
import type { CardPair, CardStat, TrumpCard } from './TRCtypes'

const deck: TrumpCard[] = [
  { name: "Saltwater Crocodile", power: 94, strength: 92, biteforce: 99, life: 70, agility: 45, speed: 35 },
  { name: "Siberian Tiger", power: 90, strength: 88, biteforce: 82, life: 20, agility: 92, speed: 78 },
  { name: "African Elephant", power: 98, strength: 99, biteforce: 40, life: 65, agility: 30, speed: 42 },
  { name: "Cheetah", power: 55, strength: 50, biteforce: 52, life: 15, agility: 98, speed: 99 },
  { name: "Grizzly Bear", power: 91, strength: 94, biteforce: 85, life: 25, agility: 60, speed: 58 }
];

function getTwoRandomCards(): CardPair {
  const firstIndex = Math.floor(Math.random() * deck.length);
  let secondIndex = Math.floor(Math.random() * deck.length);
  while (secondIndex === firstIndex) {
    secondIndex = Math.floor(Math.random() * deck.length);
  }
  return [deck[firstIndex], deck[secondIndex]];
}

const types: CardStat[] = [
  'power', 'strength', 'biteforce', 'life', 'agility', 'speed'
];

const page = () => {
  const [cards, setCards] = useState<CardPair | null>(null);
  const [round, setRound] = useState(1);
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [result, setResult] = useState('');
  const [roundComplete, setRoundComplete] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  useEffect(() => {
    setCards(getTwoRandomCards());
  }, []);

  if (!cards) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-lg font-bold text-lime-200">
        Shuffling cards...
      </main>
    );
  }

  const [p1Card, p2Card] = cards;

  function playStat(stat: CardStat) {
    if (roundComplete || gameOver) return;

    setRoundComplete(true);
    if (p1Card[stat] > p2Card[stat]) {
      setResult('Player 1 won this round');
      setP1Score(score => score + 1);
    } else if (p1Card[stat] < p2Card[stat]) {
      setResult('Player 2 won this round');
      setP2Score(score => score + 1);
    } else {
      setResult("It's a tie!");
    }
  }

  function nextCard() {
    if (!roundComplete) return;
    if (round === 10) {
      setGameOver(true);
      setResult('Game over!');
      return;
    }

    setCards(getTwoRandomCards());
    setRound(currentRound => currentRound + 1);
    setRoundComplete(false);
    setResult('');
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#1e3a2a_0%,_#0f1b15_42%,_#070d0a_100%)] px-4 py-8 text-slate-100 sm:px-6 sm:py-12">

      <div className="mx-auto w-full max-w-5xl">
        <h1 className="mb-8 text-center text-4xl font-black tracking-tight text-white sm:mb-10 sm:text-5xl">
          🦁 Animal Trump Cards
        </h1>

        <div className="mx-auto mb-8 grid max-w-2xl grid-cols-3 gap-2 sm:mb-10 sm:gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            Round <span id="round-num" className="mt-1 block text-2xl font-extrabold text-white">{round}</span>
            <span className="text-slate-500">of 10</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            Player <span id="p1-score" className="mt-1 block text-2xl font-extrabold text-white">{p1Score}</span>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-2 py-4 text-center text-xs font-semibold text-slate-400 shadow-xl backdrop-blur sm:text-sm">
            Rins <span id="p2-score" className="mt-1 block text-2xl font-extrabold text-white">{p2Score}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-5 md:grid-cols-2">
          {/* Player Card */}
          <div className="rounded-3xl border border-lime-200/15 bg-gradient-to-br from-emerald-900/40 via-slate-900/95 to-slate-950/95 p-5 shadow-2xl shadow-black/30 sm:p-7">
            <h2 id="p1-name" className="mb-5 text-center text-2xl font-extrabold text-lime-300">Player Card</h2>
            <div id="p1-stats">
              <ul className="grid gap-2.5">
                <li className="mb-2 text-center text-lg font-bold text-white">{p1Card.name}</li>
                {types.map(stat => (
                  <li key={stat}>
                    <button
                      disabled={roundComplete || gameOver}
                      onClick={() => playStat(stat)}
                      className="flex min-h-12 w-full items-center justify-between rounded-xl border border-white/10 bg-slate-950/35 px-4 py-3 text-left transition hover:border-lime-300/40 hover:bg-emerald-900/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-300 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      <span className="text-xs font-bold tracking-widest text-slate-400">{stat.toUpperCase()}</span>
                      <strong className="text-white">{p1Card[stat]}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-slate-800/80 via-slate-900/95 to-slate-950/95 p-5 shadow-2xl shadow-black/30 sm:p-7">
            {/* Computer Card */}
            <h2 id="p2-name" className="mb-5 text-center text-2xl font-extrabold text-sky-300">RINS Card</h2>
            <div id="p2-stats">
              <h3 className="mb-3 text-center text-lg font-bold text-white">
                {roundComplete || gameOver ? p2Card.name : 'Hidden card'}
              </h3>
              <ul className="grid gap-2.5">
                {types.map(stat => (
                  <li key={stat} className="flex min-h-12 items-center justify-between rounded-xl border border-white/10 bg-slate-950/35 px-4 py-3">
                    <span className="text-xs font-bold tracking-widest text-slate-400">{stat.toUpperCase()}</span>
                    <strong className="text-white">{roundComplete || gameOver ? p2Card[stat] : '??'}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-7 min-h-7 text-center text-lg font-bold text-lime-200" id="status-msg" aria-live="polite">
          {result || 'Choose a stat to play this round.'}
        </div>
        <div className="mt-4 flex justify-center">
          <button
            disabled={!roundComplete || gameOver}
            className="rounded-full border border-lime-200/30 bg-gradient-to-r from-lime-300 to-lime-500 px-7 py-3 font-extrabold text-slate-950 shadow-lg shadow-lime-950/40 transition hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-lime-200 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:brightness-100"
            onClick={nextCard}
          >
            {gameOver ? 'Game Complete' : 'Next Card'}
          </button>
        </div>
      </div>
    </main>

  )
}

export default page