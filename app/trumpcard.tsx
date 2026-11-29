'use client';

import { useState, useEffect } from 'react';
import { socket } from '@/lib/socket';
import type { TrumpCard } from './TRCtypes';

type RoundStart = {
    round: number;
    myCard: TrumpCard;
    isMyTurn: boolean;
    myScore: number;
    opponentScore: number;
};

type RoundResult = {
    stat: string;
    p1Card: TrumpCard;
    p2Card: TrumpCard;
    round: number;
    roundWinner: 'P1' | 'P2' | 'TIE';
    myScore: number;
    opponentScore: number;
};

type Scoreboard = {
    round: number;
    myScore: number;
    opponentScore: number;
};

export default function GamePage({
    onScoreboardChange,
}: {
    onScoreboardChange: (scoreboard: Scoreboard) => void;
}) {

    const [roomId, setRoomId] = useState('');
    const [roundStart, setRoundStart] = useState<RoundStart | null>(null);

    const [isJoin, setJoin] = useState(false)
    const [roomID, setroomId] = useState('')

    const [result, setResult] = useState<RoundResult | null>(null);

    const [myScore, setMyScore] = useState(0);
    const [opponentScore, setOpponentScore] = useState(0);

    const [winner, setWinner] = useState<null | string>(null);

    function joinRoom() {
        setJoin(true)
    }

    function sendStat(stat: string) {
        socket.emit('play_stat', { roomId, stat });
    }

    useEffect(() => {
        socket.connect();

        socket.on('room_created', ({ roomId }) => {
            console.log('Room created:', roomId);
            setRoomId(roomId)
        });

        socket.on('round_start', (data: RoundStart) => {
            setRoundStart(data)
            setResult(null);
            onScoreboardChange({
                round: data.round,
                myScore: data.myScore,
                opponentScore: data.opponentScore,
            });
            setMyScore(data.myScore);
            setOpponentScore(data.opponentScore);
            console.log(data);
        });

        socket.on('round_result', (result: RoundResult) => {
            console.log('Round result:', result);
            setResult(result);
            onScoreboardChange({
                round: result.round,
                myScore: result.myScore,
                opponentScore: result.opponentScore,
            });
            setMyScore(result.myScore);
            setOpponentScore(result.opponentScore);
        });

        socket.on('game_over', (data) => {
            console.log('Game over:', data);
            setWinner(data.winner);
        });

        return () => {
            socket.off('room_created');
            socket.off('round_start');
            socket.off('round_result');
            socket.off('game_over');
            socket.disconnect();
        };
    }, [onScoreboardChange]);

    console.log(myScore ?? 0, opponentScore ?? 0);
    return (
        <>
            <button
                className='bg-emerald-600 px-2 py-1 my-0.5 rounded-lg'
                onClick={() => socket.emit('create_room')}>
                Create Room
            </button>

            {isJoin &&
                <input
                    type="text"
                    placeholder='Enter invitation code here...'
                    className='bg-slate-800 m-2 rounded-lg p-1'
                    onChange={(e) => setroomId(e.target.value)}
                />}

            {!isJoin ? (<button
                className='bg-emerald-600 px-2 py-1 mx-0.5 rounded-lg'
                onClick={() => joinRoom()}>
                Join Room
            </button>) : (<button
                className='bg-emerald-600 px-2 py-1 mx-0.5 rounded-lg'
                onClick={() => {
                    setRoomId(roomID);
                    socket.emit('join_room', { roomId: roomID });
                }}>
                Confirm Join
            </button>)}

            {roomId &&
                <div className='flex flex-col mx-4'>
                    <strong>Your room ID: {roomId}</strong>
                </div>}
            {result && (
                <div className="flex flex-col bg-blue-600 mx-4 my-2 rounded-lg p-2 [&>button]:text-left">
                    {winner ? (
                        <div>
                            {winner} won the game
                        </div>
                    ) : (
                        <div>
                            {result.roundWinner} won the round with {result.stat}!
                        </div>
                    )}
                    <p>Your score: {result.myScore}</p>
                    <p>Opponent score: {result.opponentScore}</p>
                </div>
            )}
            {roundStart &&
                <div className="flex flex-col bg-red-600 mx-4 my-2 rounded-lg p-2 [&>button]:text-left">
                    <button type="button">Round {roundStart.round}</button>
                    <button type="button">{roundStart?.myCard?.name}</button>
                    <button type="button" onClick={() => sendStat('agility')}>agility {roundStart?.myCard.agility}</button>
                    <button type="button" onClick={() => sendStat('biteforce')}>biteforce {roundStart?.myCard.biteforce}</button>
                    <button type="button" onClick={() => sendStat('life')}>life {roundStart?.myCard.life}</button>
                    <button type="button" onClick={() => sendStat('power')}>power {roundStart?.myCard.power}</button>
                    <button type="button" onClick={() => sendStat('speed')}>speed {roundStart?.myCard.speed}</button>
                    <button type="button" onClick={() => sendStat('strength')}>strength {roundStart?.myCard.strength}</button>
                    <h3 >{roundStart?.isMyTurn ? 'Your turn' : "Opponent's turn"}</h3>
                    <h4>Your score: {myScore ?? 0}</h4>
                    <h4>Opponent score: {opponentScore ?? 0}</h4>
                </div>
            }
        </>
    );
}

function data(...args: any[]): void {
    throw new Error('Function not implemented.');
}
