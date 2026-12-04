FROM alpine:3.22 AS fetch
RUN apk add --no-cache curl ca-certificates
WORKDIR /build
COPY files.tsv fetch.sh ./
RUN sh fetch.sh files.tsv /srv
COPY files.tsv LICENSES.md /srv/
RUN chmod -R a=rX /srv

FROM caddy:2.10-alpine
ENV XDG_CONFIG_HOME=/tmp/caddy-config \
    XDG_DATA_HOME=/tmp/caddy-data
RUN setcap -r /usr/bin/caddy
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=fetch --chown=root:root /srv /srv
USER 65534:65534
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
