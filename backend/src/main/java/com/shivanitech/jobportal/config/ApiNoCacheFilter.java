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

@Component
public class ApiNoCacheFilter extends OncePerRequestFilter {

    private static final String CANONICAL_HOST = "shivanitech.in";

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String host = request.getHeader("X-Forwarded-Host");
        if (host == null || host.isBlank()) {
            host = request.getServerName();
        }
        String normalizedHost = host != null
                ? host.split(",")[0].split(":")[0].trim().toLowerCase(Locale.ROOT)
                : "";

        if (("GET".equalsIgnoreCase(request.getMethod()) || "HEAD".equalsIgnoreCase(request.getMethod()))
                && ("www." + CANONICAL_HOST).equals(normalizedHost)) {
            String query = request.getQueryString();
            String target = "https://" + CANONICAL_HOST + request.getRequestURI()
                    + (query != null && !query.isBlank() ? "?" + query : "");
            response.setStatus(HttpServletResponse.SC_MOVED_PERMANENTLY);
            response.setHeader(HttpHeaders.LOCATION, target);
            return;
        }

        response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

        String path = request.getRequestURI();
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
