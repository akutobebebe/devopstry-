FROM node:22-alpine AS frontend
WORKDIR /web
COPY web/package*.json ./
RUN npm ci --no-audit --no-fund
COPY web/ ./
RUN npm test && npm run build

FROM python:3.13-slim
WORKDIR /app
COPY app.py .
COPY --from=frontend /web/dist ./web/dist
EXPOSE 8080
CMD ["python", "app.py"]
