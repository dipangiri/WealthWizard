FROM node:20-bookworm

RUN apt-get update \
  && apt-get install -y --no-install-recommends openjdk-17-jdk \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

ENV PORT=5000
EXPOSE 5000

CMD ["npm", "start"]
