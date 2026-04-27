# ---------- Stage 1 ----------
FROM node:22-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build


# ---------- Stage 2 ----------
FROM nginx:alpine

# Remove default content
RUN rm -rf /usr/share/nginx/html/*

# Copy built files
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Create writable directories for non-root
RUN mkdir -p /tmp/nginx \
    /var/cache/nginx \
    /var/cache/nginx/client_temp \
    && chown -R 1000:1000 \
       /tmp/nginx \
       /var/cache/nginx \
       /usr/share/nginx/html \
       /etc/nginx

# Change nginx main config to write pid in writable location
RUN sed -i 's|/run/nginx.pid|/tmp/nginx/nginx.pid|g' /etc/nginx/nginx.conf

USER 1000

EXPOSE 5173

CMD ["nginx", "-g", "daemon off;"]