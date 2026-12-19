package com.shivanitech.jobportal.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/app-version")
@CrossOrigin(origins = "*", maxAge = 3600)
public class AppVersionController {

    @GetMapping
    public ResponseEntity<?> getAppVersion() {
        // You can later move these values to a database or application.yml
        // so you don't have to recompile the backend to change the latest version.
        return ResponseEntity.ok(Map.of(
                "latestVersion", "1.0.2",
                "forceUpdate", false,
                "updateUrl", "https://shivanitech.in/shivani-app.apk",
                "releaseNotes", "Improved background notifications, crisp alert tones, instant sync, and file upload reliability."
        ));
    }
}
