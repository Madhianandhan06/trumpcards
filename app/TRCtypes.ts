export type TrumpCard = {
  name: string;
  category?: string;
  [key: string]: string | number | undefined;
};

export type CardPair = [playerCard: TrumpCard, opponentCard: TrumpCard];