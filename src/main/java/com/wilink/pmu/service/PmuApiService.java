package com.wilink.pmu.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

/**
 * Client HTTP vers le PMU Proxy Node.js.
 *
 * Le proxy (pmu-proxy/server.js) tourne sur un serveur avec accès à
 * online.pmu.fr
 * et expose des endpoints simplifiés que ce service consomme.
 *
 * URL du proxy : configurable via application.pmu.proxy-url
 * - Développement local : http://localhost:3001
 * - Production : https://ton-proxy.onrender.com
 */
@Service
@Slf4j
@RequiredArgsConstructor
public class PmuApiService {

    @Value("${application.pmu.proxy-url:http://localhost:3001}")
    private String proxyUrl;

    private static final HttpClient HTTP_CLIENT = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();
    private final ObjectMapper objectMapper;

    // ─────────────────────────────────────────
    // DTO interne pour une course PMU
    // ─────────────────────────────────────────
    public record PmuCourse(
            int numReunion,
            int numCourse,
            String refCode,
            String hippodrome,
            String pays,
            String libelle,
            LocalDateTime dateHeure,
            int nombrePartants,
            String statutPmu) {
    }

    public record PmuResultat(
            String arrivee,
            boolean definitif) {
    }

    // ─────────────────────────────────────────
    // 1. Programme du jour (via le proxy)
    // ─────────────────────────────────────────
    public List<PmuCourse> getProgramme(String dateStr) {
        List<PmuCourse> courses = new ArrayList<>();
        try {
            String url = proxyUrl + "/programme?date=" + dateStr;
            JsonNode root = fetchJson(url);

            if (!root.path("success").asBoolean(false)) {
                log.warn("⚠️ Proxy PMU: {}", root.path("error").asText("erreur inconnue"));
                return courses;
            }

            for (JsonNode c : root.path("courses")) {
                long timestamp = c.path("heureDepart").asLong(0);
                LocalDateTime dateHeure = timestamp > 0
                        ? LocalDateTime.ofInstant(
                                java.time.Instant.ofEpochMilli(timestamp),
                                ZoneId.of("Europe/Paris"))
                        : LocalDateTime.now().plusHours(1);

                courses.add(new PmuCourse(
                        c.path("numReunion").asInt(),
                        c.path("numCourse").asInt(),
                        c.path("refCode").asText(),
                        c.path("hippodrome").asText("Inconnu") + " (R" + c.path("numReunion").asInt() + ")",
                        c.path("pays").asText("France"),
                        c.path("libelle").asText("Course"),
                        dateHeure,
                        c.path("nombrePartants").asInt(10),
                        c.path("statut").asText("PROGRAMMEE")));
            }

            log.debug("✅ Proxy PMU: {} courses récupérées pour le {}", courses.size(), dateStr);

        } catch (Exception e) {
            log.warn("⚠️ Proxy PMU indisponible ({}): {}", proxyUrl, e.getMessage());
        }
        return courses;
    }

    // ─────────────────────────────────────────
    // 2. Résultats d'une course (via le proxy)
    // ─────────────────────────────────────────
    public PmuResultat getResultats(String dateStr, int numReunion, int numCourse) {
        try {
            String url = proxyUrl + "/resultats/" + numReunion + "/" + numCourse + "?date=" + dateStr;
            JsonNode root = fetchJson(url);

            if (!root.path("success").asBoolean(false)) {
                return new PmuResultat("", false);
            }

            String arrivee = root.path("arrivee").asText("");
            boolean definitif = root.path("definitif").asBoolean(false);
            return new PmuResultat(arrivee, definitif && !arrivee.isBlank());

        } catch (Exception e) {
            log.warn("⚠️ Impossible de récupérer les résultats R{}C{}: {}", numReunion, numCourse, e.getMessage());
            return new PmuResultat("", false);
        }
    }

    // ─────────────────────────────────────────
    // Healthcheck du proxy
    // ─────────────────────────────────────────
    public boolean isProxyAvailable() {
        try {
            JsonNode root = fetchJson(proxyUrl + "/health");
            return root.path("status").asText("").equals("ok");
        } catch (Exception e) {
            return false;
        }
    }

    // ─────────────────────────────────────────
    // Utilitaire HTTP
    // ─────────────────────────────────────────
    private JsonNode fetchJson(String url) throws IOException, InterruptedException {
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(url))
                .timeout(Duration.ofSeconds(15))
                .header("Accept", "application/json")
                .GET()
                .build();

        HttpResponse<String> response = HTTP_CLIENT.send(request, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() >= 400) {
            throw new IOException("HTTP " + response.statusCode() + " pour " + url);
        }

        return objectMapper.readTree(response.body());
    }

    // ─────────────────────────────────────────
    // Utilitaire : formater date en YYYYMMDD
    // ─────────────────────────────────────────
    public static String formatDate(LocalDate date) {
        return date.format(DateTimeFormatter.ofPattern("yyyyMMdd"));
    }

    public String getProxyUrl() {
        return proxyUrl;
    }
}
