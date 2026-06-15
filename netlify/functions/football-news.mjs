export default async (req) => {
  const category = new URL(req.url).searchParams.get('category') || 'all';

  const prompt = buildPrompt(category);

  const gatewayUrl = Netlify.env.get('ANTHROPIC_BASE_URL') || 'https://api.anthropic.com';
  const apiKey = Netlify.env.get('ANTHROPIC_API_KEY');

  const response = await fetch(`${gatewayUrl}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    return Response.json({ error: 'Failed to fetch news' }, { status: 500 });
  }

  const data = await response.json();
  const text = data.content[0].text;

  let articles;
  try {
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    articles = JSON.parse(jsonMatch[0]);
  } catch {
    return Response.json({ error: 'Failed to parse news data' }, { status: 500 });
  }

  return Response.json({ articles, category });
};

function buildPrompt(category) {
  const categoryContext = {
    all: 'across all football leagues and competitions worldwide',
    premier_league: 'from the English Premier League',
    champions_league: 'from the UEFA Champions League',
    transfers: 'about player transfers, rumors, and signings',
    world_cup: 'about the FIFA World Cup and international football',
  };

  const ctx = categoryContext[category] || categoryContext.all;

  return `Generate 6 realistic, plausible football (soccer) news articles ${ctx} as of mid-2026. Return ONLY a JSON array with no markdown or extra text.

Each article must have:
- "id": number (1-6)
- "title": compelling headline
- "summary": 2-3 sentence summary
- "category": one of "Premier League", "Champions League", "Transfers", "International", "La Liga", "Serie A", "Bundesliga"
- "time": relative time like "2 hours ago", "5 hours ago", "1 day ago"
- "isBreaking": boolean (true for 1-2 articles max)
- "team1": primary team name mentioned
- "team2": secondary team name (or null)
- "emoji": single relevant emoji

Return only the JSON array, no other text.`;
}

export const config = {
  path: '/api/football-news',
};
