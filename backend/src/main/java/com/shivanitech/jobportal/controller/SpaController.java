package com.shivanitech.jobportal.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping(value = {
            "/",
            "/seeker-dashboard",
            "/employer-dashboard",
            "/admin-dashboard",
            "/jobs",
            "/jobs/**",
            "/companies",
            "/services",
            "/financial",
            "/contact",
            "/test",
            "/mobile-auth",
            "/reset-password"
    })
    public String forwardSpaRoutes() {
        return "forward:/index.html";
    }
}
