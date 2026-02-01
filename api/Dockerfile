FROM node:20-alpine

WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci || npm install

COPY . .
EXPOSE 8080

# OpenShift-friendly: run as non-root
RUN addgroup -S app && adduser -S app -G app
USER app

CMD ["npm", "start"]