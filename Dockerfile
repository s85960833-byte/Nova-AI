FROM node:26-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33

ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app

# The application starts with Node directly and never invokes npm at runtime.
# Remove the bundled npm CLI and its dependency tree from the customer image
# to reduce the shipped attack surface and third-party licence footprint.
USER root
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

COPY api ./api
COPY agents ./agents
COPY server ./server
COPY index.html builder.html studio.html ops-pilot.html ops-pilot-workspace.html ops-pilot-demo.html ops-pilot-factory-demo.html tenant-admin.html device-vault.js device-local-workspace.js privacy.html terms.html 404.html favicon.svg robots.txt sitemap.xml ./

USER node
EXPOSE 3000

# Render injects PORT at runtime (normally 10000). Probe the same port that
# server/self-host.js binds to instead of hard-coding the image default.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "const port = process.env.PORT || 3000; fetch('http://127.0.0.1:' + port + '/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server/self-host.js"]
