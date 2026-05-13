const express = require('express');
const { invoke } = require('./adapter');
const { HttpError } = require('../lib/errors');

function buildRouter(registry) {
  const router = express.Router();

  for (const entry of registry) {
    const method = entry.method.toLowerCase();
    // SSE stream for /jobs/stream
    if (entry.streaming && entry.path === '/jobs/stream') {
      router.get(entry.path, (req, res) => streamJobsSSE(req, res, entry));
      continue;
    }
    router[method](entry.path, async (req, res, next) => {
      try {
        const raw = { ...req.query, ...req.params, ...req.body };
        const out = await invoke(entry, raw);
        res.json(out);
      } catch (e) { next(e); }
    });
  }

  // Error handler
  router.use((err, req, res, next) => {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.code, message: err.message, details: err.details });
    }
    console.error(err);
    res.status(500).json({ error: 'internal', message: err.message });
  });

  return router;
}

// Server-sent events surface for stream_jobs. We replay the snapshot then push synthetic ticks
// for any currently-running jobs so the dashboard live feed has something to render.
function streamJobsSSE(req, res, entry) {
  res.writeHead(200, {
    'content-type': 'text/event-stream',
    'cache-control': 'no-cache, no-transform',
    'connection': 'keep-alive',
    'x-accel-buffering': 'no'
  });
  const { collections } = require('../data/store');
  const snapshot = collections.jobs
    .slice()
    .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
    .slice(0, 8);

  for (const job of snapshot) {
    res.write(`event: job\ndata: ${JSON.stringify({ at: job.submitted_at, job })}\n\n`);
  }

  let stopped = false;
  const tick = () => {
    if (stopped) return;
    const live = collections.jobs.filter((j) => j.status === 'queued' || j.status === 'running');
    for (const job of live) {
      if (job.status === 'queued') job.status = 'running';
      if (job.status === 'running') {
        job.progress_pct = Math.min(100, (job.progress_pct ?? 0) + 7);
        if (job.progress_pct >= 100) { job.status = 'done'; job.finished_at = new Date().toISOString(); }
      }
      res.write(`event: progress\ndata: ${JSON.stringify({ at: new Date().toISOString(), job })}\n\n`);
    }
    setTimeout(tick, 1500);
  };
  setTimeout(tick, 800);

  req.on('close', () => { stopped = true; });
}

module.exports = { buildRouter };
