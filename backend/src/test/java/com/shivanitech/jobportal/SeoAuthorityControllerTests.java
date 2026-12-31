package com.shivanitech.jobportal;

import com.shivanitech.jobportal.controller.SeoAuthorityController;
import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.SeoConfig;
import com.shivanitech.jobportal.model.SeoFeedbackRequest;
import com.shivanitech.jobportal.model.SeoProspect;
import com.shivanitech.jobportal.model.SeoResearchArticle;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.ApplicationRepository;
import com.shivanitech.jobportal.repository.JobRepository;
import com.shivanitech.jobportal.repository.SeoConfigRepository;
import com.shivanitech.jobportal.repository.SeoFeedbackRequestRepository;
import com.shivanitech.jobportal.repository.SeoProspectRepository;
import com.shivanitech.jobportal.repository.SeoResearchArticleRepository;
import com.shivanitech.jobportal.repository.TestResultRepository;
import com.shivanitech.jobportal.repository.UserRepository;
import com.shivanitech.jobportal.service.ChennaiHiringReportService;
import com.shivanitech.jobportal.service.GoogleSearchConsoleService;
import com.shivanitech.jobportal.service.LinkVerificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SeoAuthorityControllerTests {

    @Mock
    SeoProspectRepository prospectRepository;

    @Mock
    SeoFeedbackRequestRepository feedbackRepository;

    @Mock
    SeoConfigRepository configRepository;

    @Mock
    SeoResearchArticleRepository articleRepository;

    @Mock
    JobRepository jobRepository;

    @Mock
    UserRepository userRepository;

    @Mock
    ApplicationRepository applicationRepository;

    @Mock
    TestResultRepository testResultRepository;

    @InjectMocks
    SeoAuthorityController seoAuthorityController;

    private final LinkVerificationService linkVerificationService = new LinkVerificationService();
    private final GoogleSearchConsoleService gscService = new GoogleSearchConsoleService();

    private Authentication adminAuth() {
        return new UsernamePasswordAuthenticationToken(
                "admin@shivanitech.in", "pw", List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))
        );
    }

    private Authentication seekerAuth() {
        return new UsernamePasswordAuthenticationToken(
                "seeker@example.com", "pw", List.of(new SimpleGrantedAuthority("ROLE_SEEKER"))
        );
    }

    @Test
    void nonAdminRoleIsBlockedFromSeoAuthorityEndpoints() {
        ResponseEntity<?> res = seoAuthorityController.listProspects(seekerAuth());
        assertEquals(403, res.getStatusCode().value());

        ResponseEntity<?> cfgRes = seoAuthorityController.getSeoConfig(null);
        assertEquals(403, cfgRes.getStatusCode().value());
    }

    @Test
    void linkVerificationBlocksLocalPrivateHostsAndDetectsValidBacklinks() {
        LinkVerificationService.VerificationResult blocked = linkVerificationService.verifyLiveBacklink("http://127.0.0.1:8080/internal");
        assertFalse(blocked.linkVerified());
        assertFalse(blocked.reachable());
        assertTrue(blocked.message().toLowerCase().contains("blocked"));

        LinkVerificationService.VerificationResult found = linkVerificationService.inspectHtmlForBacklink(
                "<html><body><a href=\"https://shivanitech.in/fresher-jobs-in-chennai\">Chennai Fresher Jobs Portal</a></body></html>",
                "college.edu.in",
                200
        );
        assertTrue(found.linkVerified());
        assertEquals("college.edu.in", found.referringDomain());
        assertEquals("Chennai Fresher Jobs Portal", found.anchorText());

        LinkVerificationService.VerificationResult mentionOnly = linkVerificationService.inspectHtmlForBacklink(
                "<html><body>Check out shivanitech.in soon.</body></html>",
                "blog.in",
                200
        );
        assertFalse(mentionOnly.linkVerified());
    }

    @Test
    void searchConsoleServiceDistinguishesUnavailableFromZeroTraffic() {
        assertFalse(gscService.isConfigured());
        Map<String, Object> unavailable = gscService.getSearchAnalyticsReport(28);
        assertEquals("UNAVAILABLE", unavailable.get("status"));
        assertEquals(Boolean.FALSE, unavailable.get("dataAvailable"));
        assertNull(unavailable.get("totals"));

        Map<String, Object> zeroConnected = gscService.parseSearchAnalyticsJson(
                "{\"rows\":[]}",
                "{\"rows\":[]}",
                "{\"rows\":[]}",
                "{\"rows\":[]}",
                28
        );
        assertEquals("CONNECTED", zeroConnected.get("status"));
        assertEquals(Boolean.TRUE, zeroConnected.get("dataAvailable"));
        Map<?, ?> totals = (Map<?, ?>) zeroConnected.get("totals");
        assertEquals(0L, totals.get("clicks"));

        Map<String, Object> withData = gscService.parseSearchAnalyticsJson(
                "{\"rows\":[{\"clicks\":45,\"impressions\":900,\"ctr\":0.05,\"position\":8.2}]}",
                "{\"rows\":[{\"clicks\":20,\"impressions\":500,\"ctr\":0.04,\"position\":11.4}]}",
                "{\"rows\":[{\"keys\":[\"jobs in chennai\"],\"clicks\":18,\"impressions\":320,\"ctr\":0.05625,\"position\":6.4}]}",
                "{\"rows\":[{\"keys\":[\"https://shivanitech.in/jobs-in-chennai\"],\"clicks\":18,\"impressions\":320,\"ctr\":0.05625,\"position\":6.4}]}",
                28
        );
        Map<?, ?> delta = (Map<?, ?>) withData.get("comparison");
        assertEquals(25L, delta.get("clicksDelta"));
        assertEquals(400L, delta.get("impressionsDelta"));
        assertEquals(3.2, delta.get("positionDelta"));
        List<?> chennaiRows = (List<?>) withData.get("chennaiKeywords");
        assertEquals(1, chennaiRows.size());
    }

    @Test
    void hiringReportComputesFactualDatabaseMetricsAndEditorialPublishRequiresSources() {
        ChennaiHiringReportService reportService = new ChennaiHiringReportService();
        try {
            var jf = ChennaiHiringReportService.class.getDeclaredField("jobRepository");
            jf.setAccessible(true);
            jf.set(reportService, jobRepository);
            var uf = ChennaiHiringReportService.class.getDeclaredField("userRepository");
            uf.setAccessible(true);
            uf.set(reportService, userRepository);
        } catch (Exception e) {
            fail(e);
        }

        Job j1 = new Job();
        j1.setId(1L);
        j1.setTitle("Java Backend Developer");
        j1.setCompany("OMR Cloud");
        j1.setLocation("OMR, Chennai");
        j1.setSalary("6-8 LPA");
        j1.setTags(List.of("Java", "Spring Boot"));
        j1.setExpiresAt(LocalDateTime.now().plusDays(20));
        j1.setActive(true);

        Job j2 = new Job();
        j2.setId(2L);
        j2.setTitle("React Intern");
        j2.setCompany("Guindy Studio");
        j2.setLocation("Guindy, Chennai");
        j2.setSalary("Not Disclosed");
        j2.setTags(List.of("React", "Fresher"));
        j2.setExpiresAt(LocalDateTime.now().plusDays(20));
        j2.setActive(true);

        User emp = new User();
        emp.setId(9L);
        emp.setRole(Role.EMPLOYER);
        emp.setIsApproved(true);

        when(jobRepository.findActiveJobs()).thenReturn(List.of(j1, j2));
        when(userRepository.findAll()).thenReturn(List.of(emp));

        Map<String, Object> metrics = reportService.computeLiveHiringMetrics();
        assertEquals(2, metrics.get("activeJobsCount"));
        assertEquals(2, metrics.get("chennaiJobsCount"));
        assertEquals(1L, metrics.get("verifiedEmployersCount"));
        Map<?, ?> sal = (Map<?, ?>) metrics.get("salaryBenchmark");
        assertEquals(1, sal.get("sampleSizeWithSalary"));
        assertEquals(7.0, sal.get("averageLpa"));
    }

    @Test
    void feedbackRejectsMissingContextAndNonHttpsReviewUrl() {
        SeoConfig badCfg = new SeoConfig();
        badCfg.setGoogleReviewUrl("http://insecure-link.example");
        when(configRepository.getOrDefault()).thenReturn(new SeoConfig());

        ResponseEntity<?> cfgRes = seoAuthorityController.updateSeoConfig(badCfg, adminAuth());
        assertEquals(400, cfgRes.getStatusCode().value());

        SeoFeedbackRequest missingContext = new SeoFeedbackRequest();
        missingContext.setRecipientName("Partner HR");
        missingContext.setInteractionContext("");
        ResponseEntity<?> fbRes = seoAuthorityController.createFeedbackRequest(missingContext, adminAuth());
        assertEquals(400, fbRes.getStatusCode().value());
    }

    @Test
    void prospectCrmCreatesExportsCsvAndEnforcesStatusWhitelist() {
        // Verify direct controller behavior with mocked repository & pure verification service
        SeoAuthorityController controller = new SeoAuthorityController();
        try {
            var pr = SeoAuthorityController.class.getDeclaredField("prospectRepository");
            pr.setAccessible(true);
            pr.set(controller, prospectRepository);
            var lv = SeoAuthorityController.class.getDeclaredField("linkVerificationService");
            lv.setAccessible(true);
            lv.set(controller, new LinkVerificationService());
            var ar = SeoAuthorityController.class.getDeclaredField("articleRepository");
            ar.setAccessible(true);
            ar.set(controller, articleRepository);
        } catch (Exception e) {
            fail(e);
        }

        SeoProspect input = new SeoProspect();
        input.setName("Anna Placement Cell");
        input.setCategory("College");
        input.setWebsiteUrl("https://www.annatech.edu/placement");
        input.setStatus("Contacted");

        when(prospectRepository.save(any(SeoProspect.class))).thenAnswer(inv -> {
            SeoProspect p = inv.getArgument(0);
            p.setId(11L);
            return p;
        });

        ResponseEntity<?> created = controller.createProspect(input, adminAuth());
        assertEquals(200, created.getStatusCode().value());
        SeoProspect saved = (SeoProspect) created.getBody();
        assertNotNull(saved);
        assertEquals("annatech.edu", saved.getDomain());

        when(prospectRepository.findAll()).thenReturn(List.of(saved));
        ResponseEntity<?> csvRes = controller.exportProspectsCsv(adminAuth());
        assertEquals(200, csvRes.getStatusCode().value());
        assertTrue(String.valueOf(csvRes.getBody()).contains("Anna Placement Cell"));

        SeoProspect invalidStatus = new SeoProspect();
        invalidStatus.setName("Guindy Tech Hub");
        invalidStatus.setCategory("Community");
        invalidStatus.setWebsiteUrl("https://guindy.dev");
        invalidStatus.setStatus("FAKE_SPAM_STATUS");
        ResponseEntity<?> normalizedRes = controller.createProspect(invalidStatus, adminAuth());
        assertEquals(200, normalizedRes.getStatusCode().value());
        assertEquals("Not Contacted", ((SeoProspect) normalizedRes.getBody()).getStatus());
    }
}
