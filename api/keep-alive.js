/* =====================================================================
   KEEP SUPABASE AWAKE  (api/keep-alive.js)
   ---------------------------------------------------------------------
   Supabase pauses free-plan projects that have had too little database
   activity for 7 days. Vercel runs this small function once a day
   (see "crons" in vercel.json). It calls the database function
   pmdt_keep_alive(), which WRITES a timestamp into the pmdt_keepalive
   table. A real write counts as database activity, so the project
   stays awake even when nobody is taking the survey.

   You can also open https://<your-site>/api/keep-alive in a browser to
   test it. You should see {"ok":true, ...}.

   Settings (optional, in Vercel -> Project -> Settings -> Environment Variables):
     SUPABASE_URL       - defaults to the project used by the app
     SUPABASE_ANON_KEY  - defaults to the public anon key used by the app
     CRON_SECRET        - if you set this, Vercel sends it automatically with
                          each cron call, and anyone else calling the URL
                          without it is turned away
   ===================================================================== */

// Same public values as in index.html / survey.html (safe to include: the
// anon key is public by design and can only run the allowed functions)
const DEFAULT_URL = 'https://vcziwbqqzunbdaxtgxyj.supabase.co';
const DEFAULT_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZjeml3YnFxenVuYmRheHRneHlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1Nzc3MDIsImV4cCI6MjA5MTE1MzcwMn0.rH0E3oKFv1C5q5IVejp9Uany1ojfRjzdSwJdQ3S4miY';

module.exports = async function handler(req, res) {
  // If a CRON_SECRET is set, only accept calls that carry it
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== 'Bearer ' + secret) {
    return res.status(401).json({ ok: false, error: 'Unauthorised' });
  }

  const url = process.env.SUPABASE_URL || DEFAULT_URL;
  const key = process.env.SUPABASE_ANON_KEY || DEFAULT_KEY;

  try {
    // POST /rest/v1/rpc/pmdt_keep_alive  ->  runs the database function
    const r = await fetch(url + '/rest/v1/rpc/pmdt_keep_alive', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: 'Bearer ' + key
      },
      body: '{}'
    });
    const body = await r.text();
    if (!r.ok) {
      // Shows up in Vercel -> Project -> Logs, so failures are visible
      console.error('Keep-alive failed', r.status, body);
      return res.status(502).json({ ok: false, status: r.status, detail: body });
    }
    return res.status(200).json(JSON.parse(body));
  } catch (e) {
    console.error('Keep-alive error', e);
    return res.status(500).json({ ok: false, error: String(e && e.message || e) });
  }
};
