export const COLOURS = {
  red: "#dc4144", orange: "#e88835", yellow: "#e3c23e", green: "#529a59",
  teal: "#35a5a3", blue: "#4c79ce", purple: "#985cbd", pink: "#da79a9",
  brown: "#926447", black: "#252527", grey: "#969698", white: "#fafafa",
} as const;

export type Colour = keyof typeof COLOURS;
export const COLOUR_NAMES = Object.keys(COLOURS) as Colour[];
export type Palette = Partial<Record<Colour, string>>;
