FROM node:22-alpine
WORKDIR /bot
COPY package.json ./
RUN npm install --omit=dev
COPY . .
USER 1000:1000
CMD ["node", "bot.js"]
