
# --- Build ---
FROM maven:3.9-eclipse-temurin-17 AS build

WORKDIR /app

# Add the trusted Avast root certificate for Maven HTTPS inspection
COPY certs/avast-root.cer /tmp/avast-root.cer
RUN keytool -importcert -noprompt \
    -alias avast-web-mail-shield \
    -file /tmp/avast-root.cer \
    -cacerts \
    -storepass changeit

COPY pom.xml .
RUN mvn -q -B dependency:go-offline

COPY src ./src
RUN mvn -q -B package -DskipTests

# --- Runtime ---
FROM eclipse-temurin:17-jre

WORKDIR /app

# Add the trusted Avast root certificate for runtime HTTPS connections
COPY certs/avast-root.cer /tmp/avast-root.cer
RUN keytool -importcert -noprompt \
    -alias avast-web-mail-shield \
    -file /tmp/avast-root.cer \
    -cacerts \
    -storepass changeit && \
    rm /tmp/avast-root.cer

RUN useradd -r -u 1001 tariqi && \
    mkdir -p /app/uploads && \
    chown tariqi /app/uploads

COPY --from=build /app/target/tariqi-backend-1.0.0.jar app.jar

USER tariqi

ENV UPLOAD_DIR=/app/uploads

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
