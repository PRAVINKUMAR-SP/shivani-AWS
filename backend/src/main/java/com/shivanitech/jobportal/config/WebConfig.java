package com.shivanitech.jobportal.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.concurrent.TimeUnit;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Long-lived immutable cache for hashed Vite JS/CSS chunks boosts repeat Core Web Vitals
        registry.addResourceHandler("/assets/**")
                .addResourceLocations("classpath:/static/assets/")
                .setCacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable());

        registry.addResourceHandler("/icons/**", "/*.webp", "/favicon.svg", "/manifest.webmanifest")
                .addResourceLocations("classpath:/static/icons/", "classpath:/static/")
                .setCacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic());
        // Uploaded files (/uploads/** and /api/uploads/**) remain handled via UploadedFileController.
    }
}
