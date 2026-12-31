package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.SeoConfig;
import com.shivanitech.jobportal.model.SeoFeedbackRequest;
import com.shivanitech.jobportal.model.SeoProspect;
import com.shivanitech.jobportal.model.SeoResearchArticle;
import com.shivanitech.jobportal.repository.SeoConfigRepository;
import com.shivanitech.jobportal.repository.SeoFeedbackRequestRepository;
import com.shivanitech.jobportal.repository.SeoProspectRepository;
import com.shivanitech.jobportal.repository.SeoResearchArticleRepository;
import com.shivanitech.jobportal.service.ChennaiHiringReportService;
import com.shivanitech.jobportal.service.EmailService;
import com.shivanitech.jobportal.service.GoogleSearchConsoleService;
import com.shivanitech.jobportal.service.LinkVerificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api/admin/seo")
@CrossOrigin(origins = "*", maxAge = 3600)
public class SeoAuthorityController {

    private static final Set<String> VALID_PROSPECT_STATUSES = Set.of(
            "Not Contacted", "Contacted", "Replied", "Interested", "Published", "Rejected"
    );

    private static final Set<String> VALID_FEEDBACK_STATUSES = Set.of(
            "Draft", "Requested", "Received", "Responded"
    );

    @Autowired
    private SeoProspectRepository prospectRepository;

    @Autowired
    private SeoFeedbackRequestRepository feedbackRepository;

    @Autowired
    private SeoConfigRepository configRepository;

    @Autowired
    private SeoResearchArticleRepository articleRepository;

    @Autowired
    private LinkVerificationService linkVerificationService;

    @Autowired
    private GoogleSearchConsoleService gscService;

    @Autowired
    private ChennaiHiringReportService hiringReportService;

    @Autowired(required = false)
    private EmailService emailService;

    private boolean isAdmin(Authentication authentication) {
        return authentication != null && authentication.getAuthorities().stream()
                .anyMatch(a -> "ROLE_ADMIN".equals(a.getAuthority()));
    }

    private ResponseEntity<?> forbidden() {
        return ResponseEntity.status(403).body(Map.of("error", "Admin access required"));
    }

    @GetMapping("/overview")
    public ResponseEntity<?> getOverview(
            @RequestParam(defaultValue = "28") int days,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();

        List<SeoProspect> prospects = safeProspects();
        List<SeoFeedbackRequest> feedbacks = safeFeedbacks();
        List<SeoResearchArticle> articles = hiringReportService.ensureDefaultArticlesSeeded();
        SeoConfig cfg = configRepository.getOrDefault();
        Map<String, Object> hiringMetrics = hiringReportService.computeLiveHiringMetrics();
        Map<String, Object> gscSummary = gscService.getSearchAnalyticsReport(days);

        Set<String> referringDomains = new HashSet<>();
        long verifiedBacklinks = 0L;
        long publishedProspects = 0L;
        long followUpsDue = 0L;
        LocalDate today = LocalDate.now();

        for (SeoProspect p : prospects) {
            if ("Published".equalsIgnoreCase(p.getStatus())) {
                publishedProspects++;
                String dom = p.getReferringDomain() != null && !p.getReferringDomain().isBlank()
                        ? p.getReferringDomain()
                        : p.getDomain();
                if (dom != null && !dom.isBlank()) {
                    referringDomains.add(dom.toLowerCase(Locale.ROOT));
                }
            }
            if (Boolean.TRUE.equals(p.getLinkVerified())) {
                verifiedBacklinks++;
            }
            if (p.getNextFollowUpDate() != null
                    && !p.getNextFollowUpDate().isAfter(today)
                    && !"Published".equalsIgnoreCase(p.getStatus())
                    && !"Rejected".equalsIgnoreCase(p.getStatus())) {
                followUpsDue++;
            }
        }

        long requestedFeedback = feedbacks.stream().filter(f -> "Requested".equalsIgnoreCase(f.getStatus())).count();
        long receivedReviews = feedbacks.stream().filter(f ->
                "Received".equalsIgnoreCase(f.getStatus()) || "Responded".equalsIgnoreCase(f.getStatus())).count();
        long publishedArticles = articles.stream().filter(a -> "PUBLISHED".equalsIgnoreCase(a.getStatus())).count();

        Map<String, Object> summary = new LinkedHashMap<>();
        summary.put("referringDomainsCount", referringDomains.size());
        summary.put("publishedBacklinksCount", publishedProspects);
        summary.put("verifiedBacklinksCount", verifiedBacklinks);
        summary.put("totalProspectsCount", prospects.size());
        summary.put("followUpsDueCount", followUpsDue);
        summary.put("feedbackTotalCount", feedbacks.size());
        summary.put("feedbackRequestedCount", requestedFeedback);
        summary.put("feedbackReceivedCount", receivedReviews);
        summary.put("researchPublishedCount", publishedArticles);
        summary.put("researchTotalCount", articles.size());
        summary.put("googleReviewUrlConfigured", cfg.getGoogleReviewUrl() != null && !cfg.getGoogleReviewUrl().isBlank());
        summary.put("hiringMetrics", hiringMetrics);
        summary.put("searchConsole", gscSummary);
        return ResponseEntity.ok(summary);
    }

    // --- Backlink Outreach CRM ---

    @GetMapping("/prospects")
    public ResponseEntity<?> listProspects(Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        return ResponseEntity.ok(prospectRepository.findAll());
    }

    @PostMapping("/prospects")
    public ResponseEntity<?> createProspect(@RequestBody SeoProspect input, Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        if (input.getName() == null || input.getName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Organization name is required"));
        }
        String status = VALID_PROSPECT_STATUSES.contains(input.getStatus()) ? input.getStatus() : "Not Contacted";
        input.setId(null);
        input.setStatus(status);
        String sourceForDomain = input.getVerifiedBacklinkUrl() != null && !input.getVerifiedBacklinkUrl().isBlank()
                ? input.getVerifiedBacklinkUrl()
                : input.getWebsiteUrl();
        input.setDomain(linkVerificationService.extractDomain(sourceForDomain));
        if (input.getReferringDomain() == null || input.getReferringDomain().isBlank()) {
            input.setReferringDomain(input.getDomain());
        }
        input.setLinkVerified(Boolean.FALSE);
        return ResponseEntity.ok(prospectRepository.save(input));
    }

    @PutMapping("/prospects/{id}")
    public ResponseEntity<?> updateProspect(
            @PathVariable Long id,
            @RequestBody SeoProspect input,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();
        SeoProspect existing = prospectRepository.findById(id).orElse(null);
        if (existing == null) return ResponseEntity.notFound().build();

        if (input.getName() != null) existing.setName(input.getName().trim());
        if (input.getCategory() != null) existing.setCategory(input.getCategory().trim());
        if (input.getWebsiteUrl() != null) existing.setWebsiteUrl(input.getWebsiteUrl().trim());
        if (input.getContactName() != null) existing.setContactName(input.getContactName().trim());
        if (input.getContactEmail() != null) existing.setContactEmail(input.getContactEmail().trim());
        if (input.getTargetLandingPage() != null) existing.setTargetLandingPage(input.getTargetLandingPage().trim());
        if (input.getStatus() != null && VALID_PROSPECT_STATUSES.contains(input.getStatus())) {
            existing.setStatus(input.getStatus());
        }
        if (input.getVerifiedBacklinkUrl() != null) existing.setVerifiedBacklinkUrl(input.getVerifiedBacklinkUrl().trim());
        if (input.getAnchorText() != null) existing.setAnchorText(input.getAnchorText().trim());
        existing.setNextFollowUpDate(input.getNextFollowUpDate());
        if (input.getNotes() != null) existing.setNotes(input.getNotes());

        String domainSrc = existing.getVerifiedBacklinkUrl() != null && !existing.getVerifiedBacklinkUrl().isBlank()
                ? existing.getVerifiedBacklinkUrl()
                : existing.getWebsiteUrl();
        String extracted = linkVerificationService.extractDomain(domainSrc);
        if (!extracted.isBlank()) {
            existing.setDomain(extracted);
            existing.setReferringDomain(extracted);
        }
        return ResponseEntity.ok(prospectRepository.save(existing));
    }

    @DeleteMapping("/prospects/{id}")
    public ResponseEntity<?> deleteProspect(@PathVariable Long id, Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        if (prospectRepository.findById(id).isEmpty()) return ResponseEntity.notFound().build();
        prospectRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Prospect deleted"));
    }

    @PostMapping("/prospects/{id}/verify-link")
    public ResponseEntity<?> verifyProspectLink(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> payload,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();
        SeoProspect prospect = prospectRepository.findById(id).orElse(null);
        if (prospect == null) return ResponseEntity.notFound().build();

        String candidateUrl = payload != null && payload.get("url") != null && !payload.get("url").isBlank()
                ? payload.get("url").trim()
                : prospect.getVerifiedBacklinkUrl();
        if (candidateUrl == null || candidateUrl.isBlank()) {
            candidateUrl = prospect.getWebsiteUrl();
        }

        LinkVerificationService.VerificationResult res = linkVerificationService.verifyLiveBacklink(candidateUrl);
        prospect.setVerifiedBacklinkUrl(candidateUrl);
        prospect.setLinkVerified(res.linkVerified());
        prospect.setLastCheckedAt(LocalDateTime.now());
        if (!res.referringDomain().isBlank()) {
            prospect.setReferringDomain(res.referringDomain());
            prospect.setDomain(res.referringDomain());
        }
        if (res.linkVerified() && !res.anchorText().isBlank()) {
            prospect.setAnchorText(res.anchorText());
            if (!"Published".equalsIgnoreCase(prospect.getStatus())) {
                prospect.setStatus("Published");
            }
        }
        SeoProspect saved = prospectRepository.save(prospect);

        Map<String, Object> body = new LinkedHashMap<>(linkVerificationService.toMap(res));
        body.put("prospect", saved);
        return ResponseEntity.ok(body);
    }

    @GetMapping("/prospects/export")
    public ResponseEntity<?> exportProspectsCsv(Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        List<SeoProspect> all = prospectRepository.findAll();
        StringBuilder csv = new StringBuilder();
        csv.append("ID,Name,Category,Domain,WebsiteURL,ContactName,ContactEmail,TargetPage,Status,VerifiedBacklinkURL,LinkVerified,FollowUpDate,Notes\n");
        for (SeoProspect p : all) {
            csv.append(p.getId() != null ? p.getId() : "").append(',')
                    .append(csvCell(p.getName())).append(',')
                    .append(csvCell(p.getCategory())).append(',')
                    .append(csvCell(p.getDomain())).append(',')
                    .append(csvCell(p.getWebsiteUrl())).append(',')
                    .append(csvCell(p.getContactName())).append(',')
                    .append(csvCell(p.getContactEmail())).append(',')
                    .append(csvCell(p.getTargetLandingPage())).append(',')
                    .append(csvCell(p.getStatus())).append(',')
                    .append(csvCell(p.getVerifiedBacklinkUrl())).append(',')
                    .append(Boolean.TRUE.equals(p.getLinkVerified())).append(',')
                    .append(csvCell(p.getNextFollowUpDate() != null ? p.getNextFollowUpDate().toString() : "")).append(',')
                    .append(csvCell(p.getNotes())).append('\n');
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"shivanitech_backlink_prospects.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=utf-8"))
                .body(csv.toString());
    }

    // --- Reputation & Verified Google Business Config ---

    @GetMapping("/config")
    public ResponseEntity<?> getSeoConfig(Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        SeoConfig cfg = configRepository.getOrDefault();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("config", cfg);
        out.put("gscEnvConfigured", gscService.isConfigured());
        out.put("gscSiteUrl", gscService.getConfiguredSiteUrl());
        return ResponseEntity.ok(out);
    }

    @PutMapping("/config")
    public ResponseEntity<?> updateSeoConfig(@RequestBody SeoConfig input, Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        SeoConfig current = configRepository.getOrDefault();
        if (input.getBusinessName() != null && !input.getBusinessName().isBlank()) {
            current.setBusinessName(input.getBusinessName().trim());
        }
        if (input.getVerifiedLocation() != null && !input.getVerifiedLocation().isBlank()) {
            current.setVerifiedLocation(input.getVerifiedLocation().trim());
        }
        if (input.getGoogleBusinessProfileUrl() != null) {
            current.setGoogleBusinessProfileUrl(input.getGoogleBusinessProfileUrl().trim());
        }
        if (input.getGoogleReviewUrl() != null) {
            String reviewUrl = input.getGoogleReviewUrl().trim();
            if (!reviewUrl.isEmpty() && !reviewUrl.startsWith("https://")) {
                return ResponseEntity.badRequest().body(Map.of("error", "Verified Google Review URL must begin with https://"));
            }
            current.setGoogleReviewUrl(reviewUrl);
        }
        return ResponseEntity.ok(configRepository.save(current));
    }

    @GetMapping("/feedback")
    public ResponseEntity<?> listFeedbackRequests(Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        return ResponseEntity.ok(feedbackRepository.findAll());
    }

    @PostMapping("/feedback")
    public ResponseEntity<?> createFeedbackRequest(@RequestBody SeoFeedbackRequest input, Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        if (input.getRecipientName() == null || input.getRecipientName().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Recipient name is required"));
        }
        if (input.getInteractionContext() == null || input.getInteractionContext().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please document the real service/job interaction context"));
        }
        input.setId(null);
        String status = VALID_FEEDBACK_STATUSES.contains(input.getStatus()) ? input.getStatus() : "Draft";
        input.setStatus(status);
        if (input.getRatingReceived() != null && (input.getRatingReceived() < 1 || input.getRatingReceived() > 5)) {
            input.setRatingReceived(null);
        }
        return ResponseEntity.ok(feedbackRepository.save(input));
    }

    @PutMapping("/feedback/{id}")
    public ResponseEntity<?> updateFeedbackRequest(
            @PathVariable Long id,
            @RequestBody SeoFeedbackRequest input,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();
        SeoFeedbackRequest existing = feedbackRepository.findById(id).orElse(null);
        if (existing == null) return ResponseEntity.notFound().build();

        if (input.getStatus() != null && VALID_FEEDBACK_STATUSES.contains(input.getStatus())) {
            existing.setStatus(input.getStatus());
        }
        if (input.getFeedbackSummary() != null) existing.setFeedbackSummary(input.getFeedbackSummary());
        if (input.getDraftReply() != null) existing.setDraftReply(input.getDraftReply());
        if (input.getRatingReceived() != null && input.getRatingReceived() >= 1 && input.getRatingReceived() <= 5) {
            existing.setRatingReceived(input.getRatingReceived());
        }
        if (input.getInteractionContext() != null) existing.setInteractionContext(input.getInteractionContext());
        return ResponseEntity.ok(feedbackRepository.save(existing));
    }

    @PostMapping("/feedback/{id}/send-request")
    public ResponseEntity<?> sendGenuineFeedbackEmail(@PathVariable Long id, Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        SeoFeedbackRequest req = feedbackRepository.findById(id).orElse(null);
        if (req == null) return ResponseEntity.notFound().build();
        if (req.getRecipientEmail() == null || !req.getRecipientEmail().contains("@")) {
            return ResponseEntity.badRequest().body(Map.of("error", "Valid recipient email is required"));
        }
        SeoConfig cfg = configRepository.getOrDefault();
        if (cfg.getGoogleReviewUrl() == null || cfg.getGoogleReviewUrl().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Configure your verified Google Business Profile review link in Reputation Settings first."
            ));
        }

        String safeName = escapeHtml(req.getRecipientName());
        String safeUrl = escapeHtml(cfg.getGoogleReviewUrl());
        String html = "<p>Dear " + safeName + ",</p>"
                + "<p>Thank you for working with Shivani Technologies. We would appreciate your honest feedback about your experience. "
                + "Your review helps other employers and job seekers understand our services.</p>"
                + "<p>You can share your feedback here: <a href=\"" + safeUrl + "\">" + safeUrl + "</a></p>"
                + "<p>Warm regards,<br/>Shivani Technologies Team</p>";

        if (emailService == null) {
            return ResponseEntity.status(503).body(Map.of("error", "Email service is not configured on this server."));
        }
        try {
            emailService.sendCustomHtmlEmail(
                    req.getRecipientEmail().trim(),
                    "Share your honest feedback with Shivani Technologies",
                    html
            );
            req.setStatus("Requested");
            req.setRequestSentAt(LocalDateTime.now());
            return ResponseEntity.ok(feedbackRepository.save(req));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("error", "Failed to send feedback email: " + e.getMessage()));
        }
    }

    @DeleteMapping("/feedback/{id}")
    public ResponseEntity<?> deleteFeedbackRequest(@PathVariable Long id, Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        if (feedbackRepository.findById(id).isEmpty()) return ResponseEntity.notFound().build();
        feedbackRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Feedback record deleted"));
    }

    // --- Editorial Research Content Workflow ---

    @GetMapping("/articles")
    public ResponseEntity<?> listArticles(Authentication authentication) {
        if (!isAdmin(authentication)) return forbidden();
        return ResponseEntity.ok(hiringReportService.ensureDefaultArticlesSeeded());
    }

    @PutMapping("/articles/{slug}")
    public ResponseEntity<?> updateArticleDraft(
            @PathVariable String slug,
            @RequestBody SeoResearchArticle input,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();
        hiringReportService.ensureDefaultArticlesSeeded();
        SeoResearchArticle existing = articleRepository.findBySlug(slug).orElse(null);
        if (existing == null) return ResponseEntity.notFound().build();

        if (input.getTitle() != null && !input.getTitle().isBlank()) existing.setTitle(input.getTitle().trim());
        if (input.getDescription() != null && !input.getDescription().isBlank()) existing.setDescription(input.getDescription().trim());
        if (input.getH1() != null && !input.getH1().isBlank()) existing.setH1(input.getH1().trim());
        if (input.getSummary() != null) existing.setSummary(input.getSummary().trim());
        if (input.getMethodology() != null) existing.setMethodology(input.getMethodology().trim());
        if (input.getDataSources() != null) existing.setDataSources(input.getDataSources());
        if (input.getSections() != null && !input.getSections().isEmpty()) existing.setSections(input.getSections());
        if (input.getFaqs() != null) existing.setFaqs(input.getFaqs());
        if (input.getAuthorName() != null) existing.setAuthorName(input.getAuthorName().trim());
        if (input.getReviewNotes() != null) existing.setReviewNotes(input.getReviewNotes());

        // Edits after publish require re-review if status requested as IN_REVIEW/DRAFT
        if ("DRAFT".equalsIgnoreCase(input.getStatus()) || "IN_REVIEW".equalsIgnoreCase(input.getStatus())) {
            existing.setStatus(input.getStatus().toUpperCase(Locale.ROOT));
        }
        return ResponseEntity.ok(articleRepository.save(existing));
    }

    @PostMapping("/articles/{slug}/review")
    public ResponseEntity<?> submitArticleForReview(
            @PathVariable String slug,
            @RequestBody(required = false) Map<String, String> payload,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();
        hiringReportService.ensureDefaultArticlesSeeded();
        SeoResearchArticle existing = articleRepository.findBySlug(slug).orElse(null);
        if (existing == null) return ResponseEntity.notFound().build();

        if (existing.getMethodology() == null || existing.getMethodology().isBlank()
                || existing.getDataSources() == null || existing.getDataSources().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Methodology and at least one verified data source are required before editorial review."
            ));
        }
        existing.setStatus("IN_REVIEW");
        if (payload != null && payload.get("reviewNotes") != null) {
            existing.setReviewNotes(payload.get("reviewNotes"));
        }
        return ResponseEntity.ok(articleRepository.save(existing));
    }

    @PostMapping("/articles/{slug}/publish")
    public ResponseEntity<?> approveAndPublishArticle(
            @PathVariable String slug,
            @RequestBody(required = false) Map<String, String> payload,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();
        hiringReportService.ensureDefaultArticlesSeeded();
        SeoResearchArticle existing = articleRepository.findBySlug(slug).orElse(null);
        if (existing == null) return ResponseEntity.notFound().build();

        if (existing.getMethodology() == null || existing.getMethodology().isBlank()
                || existing.getDataSources() == null || existing.getDataSources().isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Cannot publish without documented methodology and cited data sources."
            ));
        }
        String reviewer = payload != null && payload.get("reviewerName") != null && !payload.get("reviewerName").isBlank()
                ? payload.get("reviewerName").trim()
                : authentication.getName();
        existing.setReviewerName(reviewer);
        if (payload != null && payload.get("reviewNotes") != null) {
            existing.setReviewNotes(payload.get("reviewNotes"));
        }
        existing.setStatus("PUBLISHED");
        existing.setPublishedAt(LocalDateTime.now());
        return ResponseEntity.ok(articleRepository.save(existing));
    }

    // --- Live Google Search Console Analytics ---

    @GetMapping("/search-console")
    public ResponseEntity<?> getSearchConsoleAnalytics(
            @RequestParam(defaultValue = "28") int days,
            Authentication authentication
    ) {
        if (!isAdmin(authentication)) return forbidden();
        return ResponseEntity.ok(gscService.getSearchAnalyticsReport(days));
    }

    private List<SeoProspect> safeProspects() {
        try {
            return prospectRepository.findAll();
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private List<SeoFeedbackRequest> safeFeedbacks() {
        try {
            return feedbackRepository.findAll();
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private String csvCell(String val) {
        if (val == null) return "\"\"";
        return "\"" + val.replace("\"", "\"\"") + "\"";
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
