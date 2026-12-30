# Stage 1: Build Spring Boot JAR with Maven Wrapper
FROM eclipse-temurin:17-jdk-jammy AS build
WORKDIR /app

COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN chmod +x mvnw && ./mvnw -B dependency:go-offline || true

COPY src src
RUN ./mvnw -B clean package -DskipTests

# Stage 2: Lightweight runtime image (glibc-based for webp-imageio compatibility)
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app

RUN mkdir -p /app/uploads/products
COPY --from=build /app/target/*.jar app.jar

ENV PORT=8081
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -Xmx350m -Xms200m"

EXPOSE 8081
CMD ["sh", "-c", "java -Dserver.port=${PORT} -jar app.jar"]