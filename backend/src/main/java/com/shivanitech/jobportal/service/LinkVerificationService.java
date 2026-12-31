package com.shivanitech.jobportal.service;

import org.springframework.stereotype.Service;

import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class LinkVerificationService {

    private static final String TARGET_DOMAIN = "shivanitech.in";
    private static final int MAX_HTML_CHARS = 512_000;
    private static final Pattern ANCHOR_PATTERN = Pattern.compile(
            "<a\\b[^>]*href\\s*=\\s*[\"']([^\"']*shivanitech\\.in[^\"']*)[\"'][^>]*>(.*?)</a>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL
    );

    private final HttpClient httpClient = HttpClient.newBuilder()
            .followRedirects(HttpClient.Redirect.NEVER)
            .connectTimeout(Duration.ofSeconds(6))
            .build();

    public record VerificationResult(
            boolean reachable,
            boolean linkVerified,
            int httpStatus,
            String referringDomain,
            String anchorText,
            String message
    ) {}

    public String extractDomain(String url) {
        if (url == null || url.isBlank()) return "";
        try {
            String normalized = url.trim().startsWith("http") ? url.trim() : "https://" + url.trim();
            URI uri = URI.create(normalized);
            String host = uri.getHost();
            if (host == null) return "";
            String lower = host.toLowerCase(Locale.ROOT);
            return lower.startsWith("www.") ? lower.substring(4) : lower;
        } catch (Exception e) {
            return "";
        }
    }

    public VerificationResult verifyLiveBacklink(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            return new VerificationResult(false, false, 0, "", "", "Backlink URL is required.");
        }

        URI uri;
        try {
            uri = URI.create(rawUrl.trim());
        } catch (Exception e) {
            return new VerificationResult(false, false, 0, "", "", "Invalid URL syntax.");
        }

        String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase(Locale.ROOT) : "";
        if (!"http".equals(scheme) && !"https".equals(scheme)) {
            return new VerificationResult(false, false, 0, "", "", "Only http:// and https:// URLs are supported.");
        }

        String host = uri.getHost();
        if (!isSafePublicHost(host)) {
            return new VerificationResult(false, false, 0, extractDomain(rawUrl), "",
                    "Blocked private, loopback, or non-public host.");
        }

        String domain = extractDomain(rawUrl);
        try {
            HttpRequest request = HttpRequest.newBuilder(uri)
                    .GET()
                    .timeout(Duration.ofSeconds(8))
                    .header("User-Agent", "ShivaniTech-SEO-Verifier/1.0 (+https://shivanitech.in)")
                    .header("Accept", "text/html,application/xhtml+xml")
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            int status = response.statusCode();
            if (status >= 300 && status < 400) {
                return new VerificationResult(true, false, status, domain, "",
                        "Target URL responded with redirect status HTTP " + status + ". Use final page URL.");
            }
            if (status < 200 || status >= 400) {
                return new VerificationResult(false, false, status, domain, "",
                        "Target page returned HTTP " + status + ".");
            }

            String body = response.body() != null ? response.body() : "";
            if (body.length() > MAX_HTML_CHARS) {
                body = body.substring(0, MAX_HTML_CHARS);
            }

            VerificationResult parsed = inspectHtmlForBacklink(body, domain, status);
            return parsed;
        } catch (Exception e) {
            return new VerificationResult(false, false, 0, domain, "",
                    "Failed to fetch target URL: " + e.getMessage());
        }
    }

    public VerificationResult inspectHtmlForBacklink(String html, String domain, int httpStatus) {
        if (html == null || html.isEmpty()) {
            return new VerificationResult(true, false, httpStatus, domain, "", "Empty response body.");
        }
        Matcher matcher = ANCHOR_PATTERN.matcher(html);
        if (matcher.find()) {
            String rawInner = matcher.group(2) != null ? matcher.group(2).replaceAll("<[^>]+>", " ").replaceAll("\\s+", " ").trim() : "";
            String anchor = rawInner.length() > 140 ? rawInner.substring(0, 140) : rawInner;
            return new VerificationResult(
                    true,
                    true,
                    httpStatus,
                    domain,
                    anchor.isEmpty() ? TARGET_DOMAIN : anchor,
                    "Verified active anchor link to shivanitech.in."
            );
        }
        if (html.toLowerCase(Locale.ROOT).contains(TARGET_DOMAIN)) {
            return new VerificationResult(
                    true,
                    false,
                    httpStatus,
                    domain,
                    "",
                    "Domain mention found in page HTML without an HTML anchor href link."
            );
        }
        return new VerificationResult(
                true,
                false,
                httpStatus,
                domain,
                "",
                "No link or mention referencing shivanitech.in was found on the fetched page."
        );
    }

    public boolean isSafePublicHost(String host) {
        if (host == null || host.isBlank()) return false;
        String lower = host.trim().toLowerCase(Locale.ROOT);
        if ("localhost".equals(lower) || lower.endsWith(".local") || lower.endsWith(".internal")) {
            return false;
        }
        try {
            InetAddress[] addresses = InetAddress.getAllByName(lower);
            if (addresses.length == 0) return false;
            for (InetAddress addr : addresses) {
                if (addr.isAnyLocalAddress()
                        || addr.isLoopbackAddress()
                        || addr.isLinkLocalAddress()
                        || addr.isSiteLocalAddress()
                        || addr.isMulticastAddress()) {
                    return false;
                }
                byte[] bytes = addr.getAddress();
                if (bytes.length == 4) {
                    int b0 = bytes[0] & 0xFF;
                    int b1 = bytes[1] & 0xFF;
                    // Block 100.64.0.0/10 carrier-grade NAT and 0.0.0.0/8
                    if (b0 == 0 || (b0 == 100 && b1 >= 64 && b1 <= 127)) {
                        return false;
                    }
                }
            }
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    public Map<String, Object> toMap(VerificationResult res) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("reachable", res.reachable());
        map.put("linkVerified", res.linkVerified());
        map.put("httpStatus", res.httpStatus());
        map.put("referringDomain", res.referringDomain());
        map.put("anchorText", res.anchorText());
        map.put("message", res.message());
        return map;
    }
}
