FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33

ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app

# No npm or third-party packages are required at runtime.
USER root
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

# Only ship the public showcase, synthetic demo, privacy/terms pages, and read-only health endpoint.
# Customer agents, auth handlers, model adapters, and workspace code are not part
# of the public marketing deployment.
COPY api/health.js ./api/health.js
COPY server/self-host.js ./server/self-host.js
COPY ops-pilot.html ops-pilot-factory-demo.html ops-pilot-demo-agent.js privacy.html terms.html 404.html favicon.svg robots.txt sitemap.xml ./

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "const port = process.env.PORT || 3000; fetch('http://127.0.0.1:' + port + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/self-host.js"]
