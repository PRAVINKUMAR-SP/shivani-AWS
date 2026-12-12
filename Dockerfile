# Multi-stage single-container build for Render (React Vite + Spring Boot + MongoDB Atlas)

# 1. Build Frontend Static Assets
FROM node:22-alpine AS frontend-build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# 2. Bundle Frontend dist into Spring Boot Static Resources & Build Fat JAR
FROM maven:3.9.9-eclipse-temurin-17-alpine AS backend-build
WORKDIR /app/backend
COPY backend/pom.xml ./
RUN mvn dependency:go-offline -B
COPY backend/src ./src
COPY --from=frontend-build /app/frontend/dist/ ./src/main/resources/static/
RUN mvn clean package -DskipTests -B

# 3. Lightweight Runtime for Render Free Tier (512MB RAM)
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app
COPY --from=backend-build /app/backend/target/jobportal-0.0.1-SNAPSHOT.jar app.jar
RUN mkdir -p /app/uploads/resumes /app/uploads/profiles

ENV JAVA_OPTS="-Xms128m -Xmx320m -XX:+UseSerialGC"
EXPOSE 8081

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -Dserver.port=${PORT:-8081} -jar app.jar"]
