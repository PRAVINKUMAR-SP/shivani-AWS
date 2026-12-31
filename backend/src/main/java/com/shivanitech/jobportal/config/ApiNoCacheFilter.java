package com.shivanitech.jobportal.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Locale;
import java.util.Map;

@Component
public class ApiNoCacheFilter extends OncePerRequestFilter {

    private static final String CANONICAL_HOST = "shivanitech.in";

    private static final Map<String, String> LEGACY_SEO_REDIRECTS = Map.of(
            "/jobs/chennai", "/jobs-in-chennai",
            "/jobs/fresher", "/fresher-jobs-in-chennai",
            "/jobs/software-developer", "/software-developer-jobs-in-chennai",
            "/jobs/java-developer", "/java-developer-jobs-in-chennai",
            "/jobs/category/remote", "/work-from-home-jobs-in-chennai"
    );

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String method = request.getMethod();
        boolean isGetOrHead = "GET".equalsIgnoreCase(method) || "HEAD".equalsIgnoreCase(method);

        String host = request.getHeader("X-Forwarded-Host");
        if (host == null || host.isBlank()) {
            host = request.getServerName();
        }
        String normalizedHost = host != null
                ? host.split(",")[0].split(":")[0].trim().toLowerCase(Locale.ROOT)
                : "";

        String path = request.getRequestURI();
        if (isGetOrHead && path != null) {
            boolean isWwwHost = ("www." + CANONICAL_HOST).equals(normalizedHost);
            boolean hasTrailingSlash = path.length() > 1
                    && path.endsWith("/")
                    && !path.startsWith("/api/")
                    && !path.startsWith("/uploads/");
            String normalizedPath = hasTrailingSlash ? path.replaceAll("/+$", "") : path;
            if (normalizedPath.isEmpty()) {
                normalizedPath = "/";
            }
            String mappedPath = LEGACY_SEO_REDIRECTS.getOrDefault(normalizedPath, normalizedPath);

            if (isWwwHost || !mappedPath.equals(path)) {
                String query = request.getQueryString();
                String hostPrefix = (isWwwHost || CANONICAL_HOST.equals(normalizedHost))
                        ? "https://" + CANONICAL_HOST
                        : "";
                String target = hostPrefix + mappedPath
                        + (query != null && !query.isBlank() ? "?" + query : "");
                response.setStatus(HttpServletResponse.SC_MOVED_PERMANENTLY);
                response.setHeader(HttpHeaders.LOCATION, target);
                return;
            }
        }

        response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

        if (path != null) {
            if (path.startsWith("/api/") && !path.startsWith("/api/uploads/")) {
                response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store, no-cache, must-revalidate, max-age=0");
                response.setHeader(HttpHeaders.PRAGMA, "no-cache");
                response.setDateHeader(HttpHeaders.EXPIRES, 0L);
            } else if ("/shivani-app.apk".equals(path)) {
                response.setHeader(HttpHeaders.CACHE_CONTROL, "no-cache, must-revalidate, max-age=0");
                response.setHeader(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ShivaniTech.apk\"");
            } else if ("/".equals(path) || "/index.html".equals(path)) {
                response.setHeader(HttpHeaders.CACHE_CONTROL, "no-cache, must-revalidate");
            }
        }
        filterChain.doFilter(request, response);
    }
}
