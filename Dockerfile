FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400

ENV NODE_ENV=production
ENV PORT=3000
WORKDIR /app

COPY api ./api
COPY agents ./agents
COPY server ./server
COPY index.html builder.html studio.html ops-pilot.html ops-pilot-workspace.html ops-pilot-demo.html ops-pilot-factory-demo.html tenant-admin.html privacy.html terms.html 404.html favicon.svg robots.txt sitemap.xml ./

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/self-host.js"]
