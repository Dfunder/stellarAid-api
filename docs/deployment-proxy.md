# Deployment: TLS termination and proxy trust

## TLS / HTTPS

StellarAid serves HTTP. In production, terminate TLS at a trusted reverse proxy or load balancer (NGINX, Caddy, cloud ALB/Ingress) and forward requests to the app over a private network.

- Expose only HTTPS to clients; redirect HTTP to HTTPS at the proxy.
- Forward `X-Forwarded-Proto`, `X-Forwarded-Host`, and `X-Forwarded-For` from the proxy.
- Keep `CORS_ORIGIN` set to explicit HTTPS origins.

## Trust proxy

When running behind a proxy, the app must know how many proxy hops to trust so IP-based controls and protocol detection use the forwarded headers safely.

Configure via environment:

```bash
# trust the first proxy hop (common: single load balancer / ingress)
TRUST_PROXY=1

# disable (default) - use direct socket address
# TRUST_PROXY=false
```

Rules:
- Set `TRUST_PROXY` to the number of trusted proxy hops in front of the app (usually `1`).
- Do **not** enable trust proxy when the app is directly reachable from the internet; clients could spoof `X-Forwarded-*` headers.
- In multi-proxy chains, set the exact hop count (for example `2`) rather than trusting all proxies.

## Secure cookies (future)

If cookie-based auth is added, issue cookies with `Secure`, `HttpOnly`, and `SameSite=Lax` (or stricter), and ensure the app only treats requests as secure when `TRUST_PROXY` is correctly configured behind TLS termination.
