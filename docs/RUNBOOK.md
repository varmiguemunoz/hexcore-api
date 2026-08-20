# hexcore API — Operations Runbook

## Rate limiting (`@fastify/rate-limit`)

### Normal operation

- Limits are stored in **Redis** (shared across all API instances).
- Defaults: **100 requests per 15 minutes** per client IP (`MAX_API_LIMIT`, `API_LIMIT_WINDOW`).
- `skipOnError` is **false** — rate limits are never silently disabled when Redis errors.

### Redis outage

When Redis is unreachable:

1. The API logs `rate_limit.event` / `redis_fallback` (warn).
2. Each process switches to an **in-memory** counter (not shared between instances).
3. A **stricter** limit applies: **30 requests per 15 minutes** per IP by default (`MAX_API_LIMIT_FALLBACK`).
4. Clients still receive **429 Too Many Requests** when exceeded — not unlimited traffic.

When Redis recovers, the next successful Redis increment logs `redis_recovered` and shared limiting resumes.

### Environment variables

| Variable                 | Default           | Purpose                               |
| ------------------------ | ----------------- | ------------------------------------- |
| `MAX_API_LIMIT`          | `100`             | Redis-backed global limit             |
| `MAX_API_LIMIT_FALLBACK` | `30`              | Per-process limit during Redis outage |
| `API_LIMIT_WINDOW`       | `900000` (15 min) | Window in milliseconds                |

### Local verification

1. Start API with Redis running (`REDIS_HOST` / `REDIS_PORT` — Docker Compose maps host port **6381** → container `6379`).
2. Confirm rate-limit headers on responses: `x-ratelimit-limit`, `x-ratelimit-remaining`.
3. Stop Redis: `docker stop hexcore-redis`
4. Send more than `MAX_API_LIMIT_FALLBACK` requests to a non-allowlisted route (e.g. `GET /api/v1/health` in a loop).
5. Expect **429** responses after the fallback threshold.
6. Restart Redis and confirm shared limiting resumes (optional: check logs for `redis_recovered`).

```bash
# Example (adjust host/port)
for i in $(seq 1 35); do curl -s -o /dev/null -w "%{http_code}\n" http://localhost:5003/api/v1/health; done
```

### Security note

Do **not** set `skipOnError: true` with a Redis store. That disables rate limiting when Redis fails and enables DoS if Redis is targeted.
