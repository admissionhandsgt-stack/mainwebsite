-- Real visitors' time to first byte, from the browser's own navigation timing (2026-12-15, owner: "get it under 550").
-- Google's field data (CrUX) put the site's mobile first byte at 855 ms (p75) while every other vital was good, and it
-- moves over 28 days. Probes on Jio and Airtel showed why: those networks reach Cloudflare's shared addresses abroad
-- (Jio → Singapore, Airtel → Marseille). This table shows real visits by edge location, cache state and network within a
-- day of a change. One row per page view: the page path (no query string), the timing phases in ms, the Cloudflare
-- location, the edge's cache state and the network number (ASN — an ISP, never a person). No IP, no user agent, no
-- account. Written by POST /api/vitals (the beacon in app/layout.tsx), kept 60 days. Raw SQL, not in schema.ts.
CREATE TABLE IF NOT EXISTS edge_vitals (
  at        timestamptz NOT NULL DEFAULT now(),
  path      text NOT NULL,
  nav       text NOT NULL,      -- navigate | reload | back_forward | prerender
  ttfb      integer NOT NULL,   -- responseStart − activationStart: what CrUX counts
  dns       integer,
  conn      integer,            -- TCP + TLS
  tls       integer,
  redirect  integer,
  req       integer,            -- request sent → first byte (the edge and, on a miss, the origin)
  colo      text,               -- Cloudflare location, e.g. SIN
  state     text,               -- HIT | STALE | MISS | PASS | STALE-ERROR
  asn       integer,
  ect       text,               -- the browser's effective connection type, where it says
  rtt       integer             -- the browser's estimate of the round trip, where it says
);
CREATE INDEX IF NOT EXISTS edge_vitals_at ON edge_vitals (at);
