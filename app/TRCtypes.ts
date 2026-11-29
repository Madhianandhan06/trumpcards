export type CardStat =
  | 'power'
  | 'strength'
  | 'biteforce'
  | 'life'
  | 'agility'
  | 'speed'
  | 'dangerScore';

export type TrumpCard = {
  name: string;
} & Record<CardStat, number>;

export type CardPair = [playerCard: TrumpCard, opponentCard: TrumpCard];