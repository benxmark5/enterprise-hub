export interface ProviderFixture {
  id: number;
  leagueId: number;
  homeTeamId: number;
  awayTeamId: number;
  kickoffAt: string;
  status: string;
  scoreHome: number;
  scoreAway: number;
}

export interface FootballProvider {
  getUpcomingFixtures(date: string): Promise<ProviderFixture[]>;
  getHeadToHead(team1Id: number, team2Id: number): Promise<any>;
  getTeamForm(teamId: number): Promise<any>;
}