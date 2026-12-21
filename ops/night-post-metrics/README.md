# Night Post aggregate metrics
This service is not deployed by GitHub Pages. Run with Node 22+, a separate writable SQLite location and an HTTPS reverse proxy. Restrict the endpoint to POST and set per-location abuse controls and a body limit at the proxy. Do not retain IP addresses, request headers, or payloads in proxy access logs for this endpoint. Only daily event counters and short-lived per-event retry IDs are stored. No Pikabu account ID, cookie, player identifier, free text, or game save is collected. Per-event IDs do not link events by player. The service cannot estimate individual retention. Keep the report command private; there is no public GET route.

Start: `METRICS_DB=/path/to/counts.sqlite node ops/night-post-metrics/server.mjs`.
Report: same command with `--report` (printed daily counters).
Enable client upload only after deployed HTTPS POSTs have been verified and the game owner has approved the destination. Set `collectorURL` in a new version of the client module; until then the game keeps milestones locally and sends nothing. Compare first-shift starts/completions on mature, multi-day windows; they are browser-level milestones, not a joined per-player cohort.
