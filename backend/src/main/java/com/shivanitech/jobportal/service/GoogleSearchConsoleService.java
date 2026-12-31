package com.shivanitech.jobportal.service;

import org.bson.Document;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.PKCS8EncodedKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Service
public class GoogleSearchConsoleService {

    private static final String TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String GSC_SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
    private static final String GSC_API_BASE = "https://www.googleapis.com/webmasters/v3/sites/";

    @Value("${gsc.site-url:${GSC_SITE_URL:}}")
    private String siteUrl;

    @Value("${gsc.service-account-json:${GSC_SERVICE_ACCOUNT_JSON:}}")
    private String serviceAccountJson;

    @Value("${gsc.client-email:${GSC_CLIENT_EMAIL:}}")
    private String clientEmail;

    @Value("${gsc.private-key:${GSC_PRIVATE_KEY:}}")
    private String privateKeyPem;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10))
            .build();

    private volatile String cachedAccessToken;
    private volatile long tokenExpiresAtEpoch = 0L;

    public record ServiceAccountCredentials(String clientEmail, String privateKeyPem) {}

    public boolean isConfigured() {
        ServiceAccountCredentials creds = resolveCredentials();
        return siteUrl != null && !siteUrl.isBlank() && creds != null;
    }

    public String getConfiguredSiteUrl() {
        return siteUrl != null ? siteUrl.trim() : "";
    }

    public ServiceAccountCredentials resolveCredentials() {
        if (serviceAccountJson != null && !serviceAccountJson.isBlank()) {
            try {
                Document doc = Document.parse(serviceAccountJson.trim());
                String email = doc.getString("client_email");
                String key = doc.getString("private_key");
                if (email != null && !email.isBlank() && key != null && !key.isBlank()) {
                    return new ServiceAccountCredentials(email.trim(), key.trim());
                }
            } catch (Exception ignored) {
            }
        }
        if (clientEmail != null && !clientEmail.isBlank() && privateKeyPem != null && !privateKeyPem.isBlank()) {
            return new ServiceAccountCredentials(clientEmail.trim(), privateKeyPem.trim());
        }
        return null;
    }

    public Map<String, Object> getSearchAnalyticsReport(int days) {
        int clampedDays = Math.max(7, Math.min(days, 90));
        if (!isConfigured()) {
            return unavailableResponse(
                    clampedDays,
                    "Google Search Console API credentials are not configured. Set GSC_SITE_URL (e.g. sc-domain:shivanitech.in) and GSC_SERVICE_ACCOUNT_JSON (or GSC_CLIENT_EMAIL + GSC_PRIVATE_KEY) in server environment variables and grant Read access in Search Console."
            );
        }

        try {
            ServiceAccountCredentials creds = resolveCredentials();
            String token = getAccessToken(creds);

            // Search Console Search Analytics typically settles with ~2 day lag
            LocalDate currentEnd = LocalDate.now().minusDays(2);
            LocalDate currentStart = currentEnd.minusDays(clampedDays - 1L);
            LocalDate prevEnd = currentStart.minusDays(1L);
            LocalDate prevStart = prevEnd.minusDays(clampedDays - 1L);

            Document currentTotalsDoc = querySearchConsole(token, currentStart, currentEnd, Collections.emptyList(), 1);
            Document prevTotalsDoc = querySearchConsole(token, prevStart, prevEnd, Collections.emptyList(), 1);
            Document queriesDoc = querySearchConsole(token, currentStart, currentEnd, List.of("query"), 25);
            Document pagesDoc = querySearchConsole(token, currentStart, currentEnd, List.of("page"), 20);

            Map<String, Object> currentTotals = extractSummaryMetrics(currentTotalsDoc);
            Map<String, Object> prevTotals = extractSummaryMetrics(prevTotalsDoc);

            List<Map<String, Object>> queries = extractRows(queriesDoc, "query", true);
            List<Map<String, Object>> pages = extractRows(pagesDoc, "page", false);

            List<Map<String, Object>> chennaiKeywords = queries.stream()
                    .filter(q -> Boolean.TRUE.equals(q.get("isChennaiTarget")))
                    .toList();

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("configured", true);
            result.put("dataAvailable", true);
            result.put("status", "CONNECTED");
            result.put("siteUrl", getConfiguredSiteUrl());
            result.put("days", clampedDays);
            result.put("currentPeriod", Map.of("startDate", currentStart.toString(), "endDate", currentEnd.toString()));
            result.put("previousPeriod", Map.of("startDate", prevStart.toString(), "endDate", prevEnd.toString()));
            result.put("totals", currentTotals);
            result.put("previousTotals", prevTotals);
            result.put("comparison", computeComparison(currentTotals, prevTotals));
            result.put("topQueries", queries);
            result.put("chennaiKeywords", chennaiKeywords);
            result.put("topPages", pages);
            result.put("fetchedAt", Instant.now().toString());
            return result;
        } catch (Exception e) {
            Map<String, Object> err = unavailableResponse(
                    clampedDays,
                    "Failed to query Google Search Console API: " + e.getMessage()
            );
            err.put("configured", true);
            err.put("status", "ERROR");
            return err;
        }
    }

    public Map<String, Object> parseSearchAnalyticsJson(
            String totalsJson,
            String prevTotalsJson,
            String queriesJson,
            String pagesJson,
            int days
    ) {
        Map<String, Object> currentTotals = extractSummaryMetrics(Document.parse(totalsJson));
        Map<String, Object> prevTotals = extractSummaryMetrics(Document.parse(prevTotalsJson));
        List<Map<String, Object>> queries = extractRows(Document.parse(queriesJson), "query", true);
        List<Map<String, Object>> pages = extractRows(Document.parse(pagesJson), "page", false);

        Map<String, Object> out = new LinkedHashMap<>();
        out.put("configured", true);
        out.put("dataAvailable", true);
        out.put("status", "CONNECTED");
        out.put("days", days);
        out.put("totals", currentTotals);
        out.put("previousTotals", prevTotals);
        out.put("comparison", computeComparison(currentTotals, prevTotals));
        out.put("topQueries", queries);
        out.put("chennaiKeywords", queries.stream().filter(q -> Boolean.TRUE.equals(q.get("isChennaiTarget"))).toList());
        out.put("topPages", pages);
        return out;
    }

    private Map<String, Object> unavailableResponse(int days, String message) {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("configured", false);
        res.put("dataAvailable", false);
        res.put("status", "UNAVAILABLE");
        res.put("siteUrl", getConfiguredSiteUrl());
        res.put("days", days);
        res.put("message", message);
        res.put("totals", null);
        res.put("previousTotals", null);
        res.put("comparison", null);
        res.put("topQueries", Collections.emptyList());
        res.put("chennaiKeywords", Collections.emptyList());
        res.put("topPages", Collections.emptyList());
        return res;
    }

    private Document querySearchConsole(
            String accessToken,
            LocalDate startDate,
            LocalDate endDate,
            List<String> dimensions,
            int rowLimit
    ) throws Exception {
        String encodedSite = URLEncoder.encode(getConfiguredSiteUrl(), StandardCharsets.UTF_8);
        String url = GSC_API_BASE + encodedSite + "/searchAnalytics/query";

        Document body = new Document()
                .append("startDate", startDate.toString())
                .append("endDate", endDate.toString())
                .append("rowLimit", rowLimit);
        if (dimensions != null && !dimensions.isEmpty()) {
            body.append("dimensions", dimensions);
        }

        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .POST(HttpRequest.BodyPublishers.ofString(body.toJson(), StandardCharsets.UTF_8))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Bearer " + accessToken)
                .header("Content-Type", "application/json")
                .build();

        HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            throw new IllegalStateException("GSC HTTP " + response.statusCode() + ": " + response.body());
        }
        return Document.parse(response.body());
    }

    private synchronized String getAccessToken(ServiceAccountCredentials creds) throws Exception {
        long now = Instant.now().getEpochSecond();
        if (cachedAccessToken != null && now < tokenExpiresAtEpoch - 60) {
            return cachedAccessToken;
        }
        String assertion = createSignedJwt(creds, now);
        String form = "grant_type=" + URLEncoder.encode("urn:ietf:params:oauth:grant-type:jwt-bearer", StandardCharsets.UTF_8)
                + "&assertion=" + URLEncoder.encode(assertion, StandardCharsets.UTF_8);

        HttpRequest req = HttpRequest.newBuilder(URI.create(TOKEN_URL))
                .POST(HttpRequest.BodyPublishers.ofString(form, StandardCharsets.UTF_8))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .build();

        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() < 200 || res.statusCode() >= 300) {
            throw new IllegalStateException("OAuth token error HTTP " + res.statusCode() + ": " + res.body());
        }
        Document tokenDoc = Document.parse(res.body());
        String token = tokenDoc.getString("access_token");
        Number expiresIn = tokenDoc.get("expires_in", Number.class);
        if (token == null || token.isBlank()) {
            throw new IllegalStateException("Empty access_token returned by Google OAuth");
        }
        cachedAccessToken = token;
        tokenExpiresAtEpoch = now + (expiresIn != null ? expiresIn.longValue() : 3600L);
        return cachedAccessToken;
    }

    public String createSignedJwt(ServiceAccountCredentials creds, long issuedAtEpoch) throws Exception {
        String headerJson = "{\"alg\":\"RS256\",\"typ\":\"JWT\"}";
        Document claims = new Document()
                .append("iss", creds.clientEmail())
                .append("scope", GSC_SCOPE)
                .append("aud", TOKEN_URL)
                .append("iat", issuedAtEpoch)
                .append("exp", issuedAtEpoch + 3600L);

        Base64.Encoder b64Url = Base64.getUrlEncoder().withoutPadding();
        String signingInput = b64Url.encodeToString(headerJson.getBytes(StandardCharsets.UTF_8))
                + "."
                + b64Url.encodeToString(claims.toJson().getBytes(StandardCharsets.UTF_8));

        PrivateKey key = parsePkcs8PrivateKey(creds.privateKeyPem());
        Signature sig = Signature.getInstance("SHA256withRSA");
        sig.initSign(key);
        sig.update(signingInput.getBytes(StandardCharsets.UTF_8));
        byte[] signatureBytes = sig.sign();
        return signingInput + "." + b64Url.encodeToString(signatureBytes);
    }

    private PrivateKey parsePkcs8PrivateKey(String pem) throws Exception {
        String cleaned = pem
                .replace("\\n", "\n")
                .replace("-----BEGIN PRIVATE KEY-----", "")
                .replace("-----END PRIVATE KEY-----", "")
                .replaceAll("\\s+", "");
        byte[] der = Base64.getDecoder().decode(cleaned);
        PKCS8EncodedKeySpec spec = new PKCS8EncodedKeySpec(der);
        return KeyFactory.getInstance("RSA").generatePrivate(spec);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> extractSummaryMetrics(Document doc) {
        Map<String, Object> m = new LinkedHashMap<>();
        List<Document> rows = doc != null ? doc.getList("rows", Document.class) : null;
        if (rows != null && !rows.isEmpty()) {
            Document r = rows.get(0);
            m.put("clicks", toLongVal(r.get("clicks")));
            m.put("impressions", toLongVal(r.get("impressions")));
            m.put("ctr", roundDouble(toDoubleVal(r.get("ctr")) * 100.0, 2));
            m.put("position", roundDouble(toDoubleVal(r.get("position")), 2));
        } else {
            // Validated empty response with zero traffic vs unavailable
            m.put("clicks", 0L);
            m.put("impressions", 0L);
            m.put("ctr", 0.0);
            m.put("position", 0.0);
        }
        return m;
    }

    private List<Map<String, Object>> extractRows(Document doc, String dimensionKey, boolean markChennaiKeywords) {
        List<Map<String, Object>> list = new ArrayList<>();
        if (doc == null) return list;
        List<Document> rows = doc.getList("rows", Document.class);
        if (rows == null) return list;

        for (Document r : rows) {
            List<String> keys = r.getList("keys", String.class);
            String keyVal = (keys != null && !keys.isEmpty()) ? keys.get(0) : "";
            Map<String, Object> row = new LinkedHashMap<>();
            row.put(dimensionKey, keyVal);
            row.put("clicks", toLongVal(r.get("clicks")));
            row.put("impressions", toLongVal(r.get("impressions")));
            row.put("ctr", roundDouble(toDoubleVal(r.get("ctr")) * 100.0, 2));
            row.put("position", roundDouble(toDoubleVal(r.get("position")), 2));
            if (markChennaiKeywords) {
                String lower = keyVal.toLowerCase(Locale.ROOT);
                boolean isChennai = lower.contains("chennai") || lower.contains("omr") || lower.contains("guindy")
                        || lower.contains("velachery") || lower.contains("tambaram")
                        || lower.contains("t nagar") || lower.contains("t. nagar")
                        || lower.contains("villivakkam") || lower.contains("ambattur")
                        || lower.contains("sholinganallur") || lower.contains("siruseri");
                row.put("isChennaiTarget", isChennai);
            }
            list.add(row);
        }
        return list;
    }

    private Map<String, Object> computeComparison(Map<String, Object> current, Map<String, Object> previous) {
        long curClicks = toLongVal(current.get("clicks"));
        long prevClicks = toLongVal(previous.get("clicks"));
        long curImp = toLongVal(current.get("impressions"));
        long prevImp = toLongVal(previous.get("impressions"));
        double curCtr = toDoubleVal(current.get("ctr"));
        double prevCtr = toDoubleVal(previous.get("ctr"));
        double curPos = toDoubleVal(current.get("position"));
        double prevPos = toDoubleVal(previous.get("position"));

        Map<String, Object> delta = new LinkedHashMap<>();
        delta.put("clicksDelta", curClicks - prevClicks);
        delta.put("impressionsDelta", curImp - prevImp);
        delta.put("ctrDelta", roundDouble(curCtr - prevCtr, 2));
        // Lower Google Search rank number means improved ranking
        delta.put("positionDelta", (curPos > 0 && prevPos > 0) ? roundDouble(prevPos - curPos, 2) : 0.0);
        return delta;
    }

    private long toLongVal(Object val) {
        return val instanceof Number n ? n.longValue() : 0L;
    }

    private double toDoubleVal(Object val) {
        return val instanceof Number n ? n.doubleValue() : 0.0;
    }

    private double roundDouble(double val, int places) {
        double factor = Math.pow(10, places);
        return Math.round(val * factor) / factor;
    }
}
