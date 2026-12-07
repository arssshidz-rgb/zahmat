# ── مهسا · image استقرار (بدون مرحله build در سرور) ──────────────────
# خروجی بیلد (dist/) از قبل آماده است؛ ایمیج فقط سرور استاتیک را اجرا می‌کند.
FROM node:20-alpine

WORKDIR /app

# فقط چیزی که در زمان اجرا لازم است
COPY server.mjs ./
COPY dist ./dist

ENV NODE_ENV=production \
    PORT=8080 \
    STATIC_DIR=/app/dist

EXPOSE 8080

# بدون root اجرا می‌شود
USER node

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||8080)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.mjs"]
