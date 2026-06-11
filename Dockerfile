FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json* ./
COPY static/app/package.json static/app/package-lock.json* ./static/app/

RUN npm install --ignore-scripts 2>/dev/null || npm install
RUN cd static/app && (npm install --ignore-scripts 2>/dev/null || npm install)

COPY . .

RUN npm run build

FROM node:22-alpine AS runtime

WORKDIR /app

RUN apk add --no-cache curl bash \
  && npm install -g @forge/cli@latest

COPY package.json package-lock.json* ./
RUN npm install --omit=dev --ignore-scripts 2>/dev/null || npm install --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/static/app/dist ./static/app/dist
COPY manifest.yml ./

EXPOSE 8000

CMD ["sh", "-c", "echo 'Build complete. Run: forge login && forge register && forge deploy && forge install' && echo 'For local dev: forge tunnel' && tail -f /dev/null"]
