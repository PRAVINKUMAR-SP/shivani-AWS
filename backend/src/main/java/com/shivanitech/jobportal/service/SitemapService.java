package com.shivanitech.jobportal.service;

import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.SeoResearchArticle;
import com.shivanitech.jobportal.repository.JobRepository;
import com.shivanitech.jobportal.repository.SeoResearchArticleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class SitemapService {

    private static final String BASE_URL = "https://shivanitech.in";
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Autowired
    private JobRepository jobRepository;

    @Autowired(required = false)
    private SeoResearchArticleRepository articleRepository;

    public String generateSitemapXml() {
        StringBuilder xml = new StringBuilder();
        xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        xml.append("<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n");

        String today = LocalDate.now().format(DATE_FORMATTER);

        // Core Pages
        addUrl(xml, BASE_URL + "/", today, "daily", "1.0");
        addUrl(xml, BASE_URL + "/jobs", today, "daily", "0.95");
        addUrl(xml, BASE_URL + "/companies", today, "weekly", "0.8");
        addUrl(xml, BASE_URL + "/services", today, "weekly", "0.8");
        addUrl(xml, BASE_URL + "/financial", today, "weekly", "0.8");
        addUrl(xml, BASE_URL + "/contact", today, "monthly", "0.7");
        addUrl(xml, BASE_URL + "/test", today, "monthly", "0.6");

        // Dedicated Chennai Keyword Landing Pages
        addUrl(xml, BASE_URL + "/jobs-in-chennai", today, "daily", "0.95");
        addUrl(xml, BASE_URL + "/it-jobs-in-chennai", today, "daily", "0.9");
        addUrl(xml, BASE_URL + "/fresher-jobs-in-chennai", today, "daily", "0.9");
        addUrl(xml, BASE_URL + "/software-developer-jobs-in-chennai", today, "daily", "0.9");
        addUrl(xml, BASE_URL + "/react-developer-jobs-in-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/java-developer-jobs-in-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/full-stack-developer-jobs-in-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/python-developer-jobs-in-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/software-testing-jobs-in-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/work-from-home-jobs-in-chennai", today, "daily", "0.85");

        // Chennai Micro-Location SEO Pages
        addUrl(xml, BASE_URL + "/jobs-in-omr-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/jobs-in-t-nagar-chennai", today, "weekly", "0.8");
        addUrl(xml, BASE_URL + "/jobs-in-velachery-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/jobs-in-guindy-chennai", today, "daily", "0.85");
        addUrl(xml, BASE_URL + "/jobs-in-tambaram-chennai", today, "weekly", "0.8");
        addUrl(xml, BASE_URL + "/jobs-in-ambattur-villivakkam-chennai", today, "weekly", "0.8");

        // Content Marketing & Career Guides Hub
        Set<String> guideSlugs = new HashSet<>(List.of(
                "fresher-it-job-guide-chennai",
                "java-spring-boot-interview-questions-chennai",
                "react-frontend-interview-prep-chennai",
                "chennai-it-hubs-salary-commute-guide"
        ));
        addUrl(xml, BASE_URL + "/career-guides", today, "weekly", "0.8");
        for (String slug : guideSlugs) {
            addUrl(xml, BASE_URL + "/career-guides/" + slug, today, "monthly", "0.8");
        }
        if (articleRepository != null) {
            for (SeoResearchArticle pub : articleRepository.findPublished()) {
                if (pub.getSlug() != null && !guideSlugs.contains(pub.getSlug())) {
                    String lastmod = pub.getPublishedAt() != null
                            ? pub.getPublishedAt().format(DATE_FORMATTER)
                            : today;
                    addUrl(xml, BASE_URL + "/career-guides/" + pub.getSlug(), lastmod, "weekly", "0.85");
                }
            }
        }

        // Additional Category Pages
        addUrl(xml, BASE_URL + "/jobs/category/mnc", today, "weekly", "0.75");
        addUrl(xml, BASE_URL + "/jobs/category/data-science", today, "weekly", "0.75");
        addUrl(xml, BASE_URL + "/jobs/category/internship", today, "weekly", "0.75");
        addUrl(xml, BASE_URL + "/jobs/category/hr", today, "weekly", "0.7");
        addUrl(xml, BASE_URL + "/jobs/category/engineering", today, "weekly", "0.75");
        addUrl(xml, BASE_URL + "/jobs/category/analytics", today, "weekly", "0.7");
        addUrl(xml, BASE_URL + "/jobs/category/project-mgmt", today, "weekly", "0.7");

        // Active, Non-Expired Dynamic Job Pages from Database
        List<Job> jobs = jobRepository.findActiveJobs();
        for (Job job : jobs) {
            if (job.getId() != null) {
                String lastmod = job.getPostedAt() != null
                        ? job.getPostedAt().format(DATE_FORMATTER)
                        : today;

                String slug = toSlug(job.getTitle() + "-" + (job.getLocation() != null ? job.getLocation() : "chennai"));
                String jobUrl = BASE_URL + "/jobs/" + job.getId() + (slug.isEmpty() ? "" : "-" + slug);
                addUrl(xml, jobUrl, lastmod, "daily", "0.85");
            }
        }

        xml.append("</urlset>");
        return xml.toString();
    }

    private void addUrl(StringBuilder xml, String loc, String lastmod, String changefreq, String priority) {
        xml.append("  <url>\n");
        xml.append("    <loc>").append(escapeXml(loc)).append("</loc>\n");
        xml.append("    <lastmod>").append(lastmod).append("</lastmod>\n");
        xml.append("    <changefreq>").append(changefreq).append("</changefreq>\n");
        xml.append("    <priority>").append(priority).append("</priority>\n");
        xml.append("  </url>\n");
    }

    public static String toSlug(String input) {
        if (input == null) return "";
        return input.toLowerCase()
                .replaceAll("[^a-z0-9\\s-]", "")
                .replaceAll("\\s+", "-")
                .replaceAll("-+", "-")
                .replaceAll("^-|-$", "");
    }

    private String escapeXml(String input) {
        if (input == null) return "";
        return input.replace("&", "&amp;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;")
                .replace("<", "&lt;")
                .replace(">", "&gt;");
    }
}
