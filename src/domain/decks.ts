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
];

export const DECK_IDS = DECKS.map((d) => d.id);
export const deckOf = (id: string) => DECKS.find((d) => d.id === id) ?? DECKS[0]!;
