# Backend Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy source code (including prisma schema)
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Install dependencies
RUN npm install --production

# Create uploads directory
RUN mkdir -p uploads

EXPOSE 3000

CMD ["node", "src/index.js"]
