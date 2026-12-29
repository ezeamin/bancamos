export type DeckInfo = { id: string; name: string; about: string; ink: string; cuts: number };

/** `cuts`: breaks in the card frame, as in a Spanish deck, where they tell the suit. */
export const DECKS: readonly DeckInfo[] = [
  { id: "la-banda", name: "La banda", about: "Amigos y familia", ink: "#1D5BBF", cuts: 0 },
  { id: "polemica", name: "Polémica", about: "Opiniones fuertes", ink: "#C9283E", cuts: 1 },
  { id: "y-si", name: "¿Y si…?", about: "Qué harías y a cambio de qué", ink: "#0B7568", cuts: 2 },
  {
    id: "en-pareja",
    name: "En pareja",
    about: "Celos, convivencia y redes",
    ink: "#B8357A",
    cuts: 3,
  },
  { id: "subidita", name: "Subidita", about: "Sexo y coqueteo", ink: "#7A1230", cuts: 4 },
  {
    id: "muy-argento",
    name: "Muy argento",
    about: "Mate, asado y fútbol",
    ink: "#1F7FB8",
    cuts: 5,
  },
  {
    id: "juicio",
    name: "El juicio",
    about: "Casos cortos, ustedes juzgan",
    ink: "#5B3A9E",
    cuts: 6,
  },
  { id: "conspiranoia", name: "Conspiranoia", about: "Creer o no creer", ink: "#3F6B1F", cuts: 7 },
  { id: "pochoclo", name: "Pochoclo", about: "Pelis, series y dibujitos", ink: "#B94E12", cuts: 8 },
  { id: "politica", name: "Política", about: "La grieta, sobre la mesa", ink: "#3A4654", cuts: 9 },
];

export const DECK_IDS = DECKS.map((d) => d.id);
export const deckOf = (id: string) => DECKS.find((d) => d.id === id) ?? DECKS[0]!;
