# Use Node.js runtime
FROM node:20-alpine

# Set working directory
WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install dependencies
RUN npm install --production

# Copy all files
COPY . .

# Expose Cloud Run port
EXPOSE 8080

# Start backend server
CMD ["node", "src/server.js"]
