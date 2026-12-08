FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
USER 1000:1000
EXPOSE 4107
CMD ["node", "server.js"]
