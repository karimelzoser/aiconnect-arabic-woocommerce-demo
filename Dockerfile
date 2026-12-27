FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY index.html server.mjs store.mjs agent.mjs ./
ENV PORT=7108
EXPOSE 7108
CMD ["node", "server.mjs"]
