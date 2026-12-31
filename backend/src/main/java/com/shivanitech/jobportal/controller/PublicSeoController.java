package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.SeoResearchArticle;
import com.shivanitech.jobportal.service.ChennaiHiringReportService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/public/seo")
@CrossOrigin(origins = "*")
public class PublicSeoController {

    @Autowired
    private ChennaiHiringReportService hiringReportService;

    @GetMapping("/guides")
    public ResponseEntity<?> getPublishedGuides() {
        return ResponseEntity.ok(hiringReportService.getPublishedArticles());
    }

    @GetMapping("/guides/{slug}")
    public ResponseEntity<?> getPublishedGuideBySlug(@PathVariable String slug) {
        SeoResearchArticle article = hiringReportService.getPublishedArticleBySlug(slug).orElse(null);
        if (article == null) {
            return ResponseEntity.notFound().build();
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("article", article);
        if (Boolean.TRUE.equals(article.getUseLivePlatformData())) {
            out.put("hiringMetrics", hiringReportService.computeLiveHiringMetrics());
        }
        return ResponseEntity.ok(out);
    }

    @GetMapping("/hiring-report")
    public ResponseEntity<?> getLiveHiringMetrics() {
        return ResponseEntity.ok(hiringReportService.computeLiveHiringMetrics());
    }
}
