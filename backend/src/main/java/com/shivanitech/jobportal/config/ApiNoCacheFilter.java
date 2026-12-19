package com.shivanitech.jobportal.config;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class ApiNoCacheFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path != null) {
            if (path.startsWith("/api/") && !path.startsWith("/api/uploads/")) {
                response.setHeader(HttpHeaders.CACHE_CONTROL, "no-store, no-cache, must-revalidate, max-age=0");
                response.setHeader(HttpHeaders.PRAGMA, "no-cache");
                response.setDateHeader(HttpHeaders.EXPIRES, 0L);
            } else if ("/shivani-app.apk".equals(path)) {
                response.setHeader(HttpHeaders.CACHE_CONTROL, "no-cache, must-revalidate, max-age=0");
                response.setHeader(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"ShivaniTech.apk\"");
            }
        }
        filterChain.doFilter(request, response);
    }
}
