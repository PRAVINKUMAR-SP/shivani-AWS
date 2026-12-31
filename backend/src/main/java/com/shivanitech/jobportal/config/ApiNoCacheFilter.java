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

    private static final Map<String, String> LEGACY_SEO_REDIRECTS = Map.ofEntries(
            Map.entry("/jobs/chennai", "/jobs-in-chennai"),
            Map.entry("/jobs/it", "/it-jobs-in-chennai"),
            Map.entry("/jobs/it-chennai", "/it-jobs-in-chennai"),
            Map.entry("/jobs/fresher", "/fresher-jobs-in-chennai"),
            Map.entry("/jobs/software-developer", "/software-developer-jobs-in-chennai"),
            Map.entry("/jobs/react-developer", "/react-developer-jobs-in-chennai"),
            Map.entry("/jobs/java-developer", "/java-developer-jobs-in-chennai"),
            Map.entry("/jobs/full-stack", "/full-stack-developer-jobs-in-chennai"),
            Map.entry("/jobs/python", "/python-developer-jobs-in-chennai"),
            Map.entry("/jobs/qa", "/software-testing-jobs-in-chennai"),
            Map.entry("/jobs/testing", "/software-testing-jobs-in-chennai"),
            Map.entry("/jobs/category/remote", "/work-from-home-jobs-in-chennai"),
            Map.entry("/jobs/category/fresher", "/fresher-jobs-in-chennai"),
            Map.entry("/jobs/category/software-developer", "/software-developer-jobs-in-chennai"),
            Map.entry("/jobs/category/react-developer", "/react-developer-jobs-in-chennai"),
            Map.entry("/jobs/category/java-developer", "/java-developer-jobs-in-chennai"),
            Map.entry("/jobs/category/full-stack", "/full-stack-developer-jobs-in-chennai"),
            Map.entry("/jobs/category/python", "/python-developer-jobs-in-chennai"),
            Map.entry("/jobs/category/qa", "/software-testing-jobs-in-chennai"),
            Map.entry("/jobs/category/testing", "/software-testing-jobs-in-chennai"),
            Map.entry("/jobs/omr", "/jobs-in-omr-chennai"),
            Map.entry("/jobs/guindy", "/jobs-in-guindy-chennai"),
            Map.entry("/jobs/velachery", "/jobs-in-velachery-chennai"),
            Map.entry("/jobs/tambaram", "/jobs-in-tambaram-chennai"),
            Map.entry("/jobs/t-nagar", "/jobs-in-t-nagar-chennai"),
            Map.entry("/jobs/ambattur", "/jobs-in-ambattur-villivakkam-chennai"),
            Map.entry("/jobs/villivakkam", "/jobs-in-ambattur-villivakkam-chennai")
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
        response.setHeader("X-Content-Type-Options", "nosniff");

        if (path != null) {
            if ("/seeker-dashboard".equals(path) || "/employer-dashboard".equals(path)
                    || "/admin-dashboard".equals(path) || "/mobile-auth".equals(path)
                    || "/reset-password".equals(path)) {
                response.setHeader("X-Robots-Tag", "noindex, nofollow");
            }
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
