// src/lib/intelligence/parser.ts
// Pure TypeScript parser — no external API calls.
// Accepts JSON, CSV, numbered-list, one-liner, or pipe/dash formats.

export type ParsedMatch = {
  home_team: string;
  away_team: string;
  competition?: string | null;
  country?: string | null;
  kickoff_at?: string | null; // ISO 8601
  venue?: string | null;
  home_logo_url?: string | null;
  away_logo_url?: string | null;
};

const TZ = 'Africa/Nairobi'; // bare times are interpreted as Nairobi local

function toIsoIfPossible(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s) return null;

  // Already ISO?
  const iso = new Date(s);
  if (!Number.isNaN(iso.getTime()) && /\d{4}-\d{2}-\d{2}/.test(s)) {
    return iso.toISOString();
  }

  // "17 Dec 2026 23:00" or "Dec 17 2026 23:00"
  const m = s.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})[,\s]+(\d{1,2}):(\d{2})/);
  if (m) {
    const [, d, mon, y, h, mi] = m;
    const dt = new Date(`${mon} ${d}, ${y} ${h}:${mi}:00 ${TZ}`);
    if (!Number.isNaN(dt.getTime())) return dt.toISOString();
  }

  // "23:00" alone with a separate date handled by the caller — fallback to now + 0
  return null;
}

function cleanName(n: string): string {
  return n.replace(/\s+/g, ' ').trim();
}

// Try JSON first
function tryJson(raw: string): ParsedMatch[] {
  try {
    const data = JSON.parse(raw);
    const arr = Array.isArray(data) ? data : data?.matches || [];
    return arr
      .map((m: any) => ({
        home_team: cleanName(m.home_team || m.home || m.homeTeam || ''),
        away_team: cleanName(m.away_team || m.away || m.awayTeam || ''),
        competition: m.competition || m.league || null,
        country: m.country || null,
        kickoff_at: toIsoIfPossible(m.kickoff_at || m.kickoff || m.date),
        venue: m.venue || null,
        home_logo_url: m.home_logo_url || m.home_logo || null,
        away_logo_url: m.away_logo_url || m.away_logo || null,
      }))
      .filter((m: ParsedMatch) => m.home_team && m.away_team);
  } catch {
    return [];
  }
}

// Try CSV: header row with home_team, away_team, competition, kickoff_at, venue
function tryCsv(raw: string): ParsedMatch[] {
  const lines = raw.split(/\r?\n/).filter(l => l.trim());
  if (lines.length < 2) return [];

  const header = lines[0].split(',').map(h => h.trim().toLowerCase());
  const hi = header.indexOf('home_team');
  const ai = header.indexOf('away_team');
  if (hi < 0 || ai < 0) return [];

  const ci = header.indexOf('competition');
  const ki = header.indexOf('kickoff_at');
  const vi = header.indexOf('venue');
  const coi = header.indexOf('country');

  const out: ParsedMatch[] = [];
  for (const line of lines.slice(1)) {
    const cols = line.split(',').map(c => c.trim());
    const home = cols[hi];
    const away = cols[ai];
    if (!home || !away) continue;
    out.push({
      home_team: cleanName(home),
      away_team: cleanName(away),
      competition: ci >= 0 ? cols[ci] || null : null,
      country: coi >= 0 ? cols[coi] || null : null,
      kickoff_at: ki >= 0 ? toIsoIfPossible(cols[ki]) : null,
      venue: vi >= 0 ? cols[vi] || null : null,
    });
  }
  return out;
}

// Try numbered list:
//   7. Al Riyadh   vs Al Ittihad
//      Kick-off: 17:45
//      Venue: To be verified
function tryNumberedList(raw: string): ParsedMatch[] {
  const out: ParsedMatch[] = [];
  const blocks = raw.split(/\n\s*\n/);

  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;

    // first non-empty line should contain "vs" or "v"
    const first = lines.find(l => /\bvs\.?\b|\bv\b/i.test(l));
    if (!first) continue;

    const cleaned = first.replace(/^\d+[\.\)]\s*/, '');
    const parts = cleaned.split(/\s+(?:vs\.?|v)\s+/i);
    if (parts.length < 2) continue;
    const home = cleanName(parts[0]);
    const away = cleanName(parts[1]);

    let kickoffRaw: string | null = null;
    let venue: string | null = null;
    let competition: string | null = null;

    for (const line of lines) {
      const k = line.match(/kick-?off\s*:\s*(.+)/i);
      if (k) kickoffRaw = k[1].trim();
      const v = line.match(/venue\s*:\s*(.+)/i);
      if (v) venue = v[1].trim() === 'To be verified' ? null : v[1].trim();
      const c = line.match(/(?:competition|league)\s*:\s*(.+)/i);
      if (c) competition = c[1].trim();
    }

    out.push({
      home_team: home,
      away_team: away,
      kickoff_at: toIsoIfPossible(kickoffRaw),
      venue,
      competition,
    });
  }

  return out;
}

// Try one-line format with separators
// "Ajax vs Getafe - UEFA Conference League - 2026-12-17 23:00 - Johan Cruyff Arena"
function tryOneLiner(raw: string): ParsedMatch[] {
  const out: ParsedMatch[] = [];
  const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

  for (const line of lines) {
    const sep = line.includes('|') ? '|' : '-';
    if (!line.includes(' vs ') && !line.includes(' vs. ')) continue;
    if (!line.includes(sep)) continue;

    const chunks = line.split(sep).map(c => c.trim());
    if (chunks.length < 3) continue;

    const teams = chunks[0].split(/\s+vs\.?\s+/i);
    if (teams.length < 2) continue;

    const home = cleanName(teams[0]);
    const away = cleanName(teams[1]);

    // Heuristic: find the date-ish chunk and the venue chunk
    let kickoff: string | null = null;
    let venue: string | null = null;
    let competition: string | null = null;

    for (const c of chunks.slice(1)) {
      if (!kickoff && /\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3}/.test(c)) {
        kickoff = toIsoIfPossible(c);
      } else if (!competition && /league|cup|liga|serie|bundes|ligue|premier/i.test(c)) {
        competition = c;
      } else if (!venue) {
        venue = c;
      }
    }

    out.push({ home_team: home, away_team: away, kickoff_at: kickoff, venue, competition });
  }
  return out;
}

// Main: try every parser, return the one with most matches
export function parseRawInput(raw: string): { matches: ParsedMatch[]; format: string } {
  const candidates = [
    { format: 'json', matches: tryJson(raw) },
    { format: 'csv', matches: tryCsv(raw) },
    { format: 'numbered_list', matches: tryNumberedList(raw) },
    { format: 'one_liner', matches: tryOneLiner(raw) },
  ];

  let best = candidates[0];
  for (const c of candidates) {
    if (c.matches.length > best.matches.length) best = c;
  }
  return best;
}

// Deterministic provider_id from home+away+kickoff so re-pasting doesn't duplicate
export function pseudoProviderId(m: ParsedMatch): number {
  const key = `${m.home_team}|${m.away_team}|${m.kickoff_at || 'no-date'}`.toLowerCase();
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  // negative → positive, keep under 2^31 (fits in Postgres int)
  return Math.abs(hash) % 2000000000;
}
