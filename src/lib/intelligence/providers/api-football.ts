import axios from 'axios';
import { FootballProvider, ProviderFixture } from './types';
import { supabaseAdmin } from '@/lib/supabase/admin';

const BASE_URL = 'https://v3.football.api-sports.io';
const API_KEY = process.env.API_FOOTBALL_KEY;

async function logUsage(endpoint: string, status: number) {
  await supabaseAdmin.from('sports_api_usage').insert({
    provider: 'api-football',
    endpoint,
    status_code: status,
  });
}

export class ApiFootballProvider implements FootballProvider {
  private headers = { 'x-apisports-key': API_KEY };

  async getUpcomingFixtures(date: string): Promise<ProviderFixture[]> {
    const res = await axios.get(`${BASE_URL}/fixtures?date=${date}`, { headers: this.headers });
    await logUsage('fixtures', res.status);
    
    return res.data.response.map((f: any) => ({
      id: f.fixture.id,
      leagueId: f.league.id,
      homeTeamId: f.teams.home.id,
      awayTeamId: f.teams.away.id,
      kickoffAt: f.fixture.date,
      status: f.fixture.status.short,
      scoreHome: f.goals.home ?? 0,
      scoreAway: f.goals.away ?? 0,
    }));
  }

  async getHeadToHead(team1Id: number, team2Id: number): Promise<any> {
    const res = await axios.get(`${BASE_URL}/fixtures/headtohead?h2h=${team1Id}-${team2Id}&last=5`, { headers: this.headers });
    await logUsage('h2h', res.status);
    return res.data.response;
  }

  async getTeamForm(teamId: number): Promise<any> {
    const res = await axios.get(`${BASE_URL}/fixtures?team=${teamId}&last=5`, { headers: this.headers });
    await logUsage('team_form', res.status);
    return res.data.response;
  }
}