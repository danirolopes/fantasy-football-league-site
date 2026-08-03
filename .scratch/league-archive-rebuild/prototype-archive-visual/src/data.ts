/** PROTOTYPE mock data — distilled from Watch Your Mouth archive (not live). */

export type Champion = {
  year: number;
  owner: string;
  team: string;
};

export type StandingRow = {
  rank: number;
  owner: string;
  team: string;
  record: string;
  pointsFor: number;
  final: number;
};

export type CareerSeason = {
  year: number;
  team: string;
  record: string;
  final: number;
  pointsFor: number;
};

export const LEAGUE = "Watch Your Mouth";

export const CHAMPIONS: Champion[] = [
  { year: 2021, owner: "Guilherme", team: "Sdds Brady FC" },
  { year: 2020, owner: "Eduardo", team: "2Pack" },
  { year: 2019, owner: "Gustavo", team: "Chernobyl FC" },
  { year: 2018, owner: "Joao Victor", team: "Gurley AND Barkley S2" },
  { year: 2017, owner: "Gabriel", team: "Gang Green" },
  { year: 2016, owner: "Gustavo", team: "Steelao da massa" },
  { year: 2015, owner: "Joao Victor", team: "Giants" },
];

export const SEASON_YEAR = 2020;

export const STANDINGS_2020: StandingRow[] = [
  { rank: 1, owner: "Eduardo", team: "2Pack", record: "14-0-0", pointsFor: 1770.52, final: 1 },
  { rank: 2, owner: "Joao Victor", team: "Why Always Me", record: "9-5-0", pointsFor: 1607.94, final: 2 },
  { rank: 3, owner: "Lucas", team: "Crying King", record: "8-6-0", pointsFor: 1555.84, final: 4 },
  { rank: 4, owner: "Gabriel", team: "Gang Green", record: "8-6-0", pointsFor: 1631.52, final: 3 },
  { rank: 5, owner: "Pitico", team: "AE PITICO DAQL NAIPE NE", record: "8-6-0", pointsFor: 1641.08, final: 5 },
  { rank: 6, owner: "Bernardo", team: "BezaDesembolando", record: "7-7-0", pointsFor: 1558.92, final: 6 },
  { rank: 7, owner: "Victor", team: "Lauar Team", record: "7-7-0", pointsFor: 1607.96, final: 7 },
  { rank: 8, owner: "Gustavo", team: "Chernobyl FC", record: "6-8-0", pointsFor: 1575.68, final: 8 },
  { rank: 9, owner: "Guilherme", team: "We are on to Cincinnati", record: "5-9-0", pointsFor: 1437.66, final: 9 },
  { rank: 10, owner: "Casao", team: "Blessed Coreaninha", record: "5-9-0", pointsFor: 1438.06, final: 10 },
  { rank: 11, owner: "Caio", team: "Goatseason12", record: "4-10-0", pointsFor: 1438.86, final: 11 },
  { rank: 12, owner: "Daniel", team: "GOBulldogs FC", record: "3-11-0", pointsFor: 1452.28, final: 12 },
];

export const CAREER_OWNER = "Gustavo";

export const CAREER: CareerSeason[] = [
  { year: 2021, team: "Chernobyl FC", record: "7-7-0", final: 6, pointsFor: 1512.4 },
  { year: 2020, team: "Chernobyl FC", record: "6-8-0", final: 8, pointsFor: 1575.68 },
  { year: 2019, team: "Chernobyl FC", record: "11-3-0", final: 1, pointsFor: 1688.2 },
  { year: 2018, team: "Steelao", record: "8-5-0", final: 4, pointsFor: 1490.1 },
  { year: 2017, team: "Steelao da massa", record: "6-7-0", final: 7, pointsFor: 1320.5 },
  { year: 2016, team: "Steelao da massa", record: "10-3-0", final: 1, pointsFor: 1455.0 },
  { year: 2015, team: "Steelers BR", record: "5-8-0", final: 9, pointsFor: 1188.0 },
];

export const OWNERS = [
  { name: "Joao Victor", titles: 2, seasons: 7 },
  { name: "Gustavo", titles: 2, seasons: 7 },
  { name: "Gabriel", titles: 1, seasons: 7 },
  { name: "Eduardo", titles: 1, seasons: 6 },
  { name: "Guilherme", titles: 1, seasons: 5 },
  { name: "Lucas", titles: 0, seasons: 7 },
  { name: "Victor", titles: 0, seasons: 7 },
  { name: "Bernardo", titles: 0, seasons: 6 },
  { name: "Pitico", titles: 0, seasons: 5 },
  { name: "Casao", titles: 0, seasons: 6 },
  { name: "Caio", titles: 0, seasons: 5 },
  { name: "Daniel", titles: 0, seasons: 7 },
];

export type Surface = "home" | "season" | "career";
