package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.service.SeoRenderService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class SpaController {

    @Autowired
    private SeoRenderService seoRenderService;

    @GetMapping(value = {
            "/",
            "/seeker-dashboard",
            "/employer-dashboard",
            "/admin-dashboard",
            "/jobs",
            "/jobs/**",
            "/jobs-in-chennai",
            "/it-jobs-in-chennai",
            "/fresher-jobs-in-chennai",
            "/software-developer-jobs-in-chennai",
            "/react-developer-jobs-in-chennai",
            "/java-developer-jobs-in-chennai",
            "/full-stack-developer-jobs-in-chennai",
            "/python-developer-jobs-in-chennai",
            "/software-testing-jobs-in-chennai",
            "/work-from-home-jobs-in-chennai",
            "/jobs-in-omr-chennai",
            "/jobs-in-t-nagar-chennai",
            "/jobs-in-velachery-chennai",
            "/jobs-in-guindy-chennai",
            "/jobs-in-tambaram-chennai",
            "/jobs-in-ambattur-villivakkam-chennai",
            "/career-guides",
            "/career-guides/**",
            "/companies",
            "/services",
            "/financial",
            "/contact",
            "/test",
            "/mobile-auth",
            "/reset-password"
    }, produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> renderSeoRoute(HttpServletRequest request) {
        SeoRenderService.RenderedPage rendered = seoRenderService.renderRoute(request.getRequestURI());
        return ResponseEntity.status(rendered.status())
                .contentType(MediaType.TEXT_HTML)
                .cacheControl(CacheControl.noCache().mustRevalidate())
                .body(rendered.html());
    }
}
