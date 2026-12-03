export type CardData = {
  text: string;
  imageUrl: string;
  toName?: string;
  fromName?: string;
  seed?: number;
  createdAt?: number;
};

export type GenerateResponse = {
  text: string;
  imageUrl: string;
  seed?: number;
};

export type CardMode = "self" | "send" | "received";
