FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
USER 1000:1000
EXPOSE 8787
CMD ["node", "server.js"]
