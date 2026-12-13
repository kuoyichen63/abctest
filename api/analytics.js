// Vercel Serverless Function — Upstash Redis Analytics for FCU COIEE/CSIE Island
// Supports UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN
// and Vercel Marketplace KV_REST_API_URL / KV_REST_API_TOKEN.

function getUpstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  return { url: url.replace(/\/+$/, ''), token };
}

function getTaipeiDateStr(offsetDays = 0) {
  const now = new Date(Date.now() + 8 * 3600 * 1000 - offsetDays * 86400 * 1000);
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function redisPipeline(commands) {
  const { url, token } = getUpstashConfig();
  if (!url || !token) return null;
  const resp = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(commands),
  });
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`Upstash HTTP ${resp.status}: ${txt.slice(0, 160)}`);
  }
  return resp.json();
}

function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(req.body);
  } catch {
    return {};
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const { url, token } = getUpstashConfig();
  const configured = Boolean(url && token);

  try {
    if (req.method === 'POST') {
      const body = parseBody(req);
      const action = String(body.action || 'visit');
      const visitorId = String(body.visitorId || 'anon').slice(0, 64);
      const sessionId = String(body.sessionId || `${visitorId}-${Date.now()}`).slice(0, 64);
      const today = getTaipeiDateStr(0);

      if (!configured) {
        return res.status(200).json({ ok: true, connected: false, mode: 'unconfigured' });
      }

      if (action === 'visit') {
        const cmds = [
          ['INCR', 'coiee:visits:total'],
          ['PFADD', 'coiee:visitors:unique', visitorId],
          ['INCR', `coiee:daily:visits:${today}`],
          ['EXPIRE', `coiee:daily:visits:${today}`, 60 * 60 * 24 * 180],
          ['PFADD', `coiee:daily:unique:${today}`, visitorId],
          ['EXPIRE', `coiee:daily:unique:${today}`, 60 * 60 * 24 * 180],
          ['PFADD', 'coiee:dwell:sessions', sessionId],
        ];
        await redisPipeline(cmds);
        return res.status(200).json({ ok: true, connected: true, date: today });
      }

      if (action === 'duration') {
        const delta = Math.max(0, Math.min(3600, Math.round(Number(body.deltaSec) || 0)));
        if (delta > 0) {
          const cmds = [
            ['INCRBY', 'coiee:dwell:totalSec', delta],
            ['PFADD', 'coiee:dwell:sessions', sessionId],
          ];
          await redisPipeline(cmds);
        }
        return res.status(200).json({ ok: true, connected: true, recordedSec: delta });
      }

      return res.status(400).json({ ok: false, error: 'Unknown action' });
    }

    if (req.method === 'GET') {
      const days = 14;
      const dates = [];
      for (let i = days - 1; i >= 0; i--) {
        dates.push(getTaipeiDateStr(i));
      }

      if (!configured) {
        return res.status(200).json({
          ok: true,
          connected: false,
          totalVisits: 0,
          uniqueVisitors: 0,
          avgDurationSec: 0,
          todayVisits: 0,
          todayUnique: 0,
          daily: dates.map((d) => ({ date: d, visits: 0, unique: 0 })),
          hint: '請在 Vercel 專案設定 UPSTASH_REDIS_REST_URL 與 UPSTASH_REDIS_REST_TOKEN 環境變數。',
        });
      }

      const cmds = [
        ['GET', 'coiee:visits:total'],
        ['PFCOUNT', 'coiee:visitors:unique'],
        ['GET', 'coiee:dwell:totalSec'],
        ['PFCOUNT', 'coiee:dwell:sessions'],
      ];
      for (const d of dates) {
        cmds.push(['GET', `coiee:daily:visits:${d}`]);
        cmds.push(['PFCOUNT', `coiee:daily:unique:${d}`]);
      }

      const results = await redisPipeline(cmds);
      const val = (idx) => Number(results[idx]?.result || 0);

      const totalVisits = val(0);
      const uniqueVisitors = val(1);
      const totalDwellSec = val(2);
      const totalSessions = Math.max(val(3), totalVisits, 1);
      const avgDurationSec = totalDwellSec > 0 ? Math.round(totalDwellSec / totalSessions) : 0;

      const daily = dates.map((date, i) => ({
        date,
        visits: val(4 + i * 2),
        unique: val(4 + i * 2 + 1),
      }));
      const todayEntry = daily[daily.length - 1] || { visits: 0, unique: 0 };

      return res.status(200).json({
        ok: true,
        connected: true,
        totalVisits,
        uniqueVisitors,
        avgDurationSec,
        todayVisits: todayEntry.visits,
        todayUnique: todayEntry.unique,
        daily,
        timezone: 'Asia/Taipei',
      });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      connected: false,
      error: err?.message || 'Analytics service error',
    });
  }
};
