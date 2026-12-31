package com.shivanitech.jobportal;

import com.shivanitech.jobportal.config.ApiNoCacheFilter;
import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.repository.JobRepository;
import com.shivanitech.jobportal.service.SeoRenderService;
import com.shivanitech.jobportal.service.SitemapService;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class Phase3SeoValidationTests {

    private static final List<String> ALL_GROWTH_URLS = List.of(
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
            "/career-guides/fresher-it-job-guide-chennai",
            "/career-guides/java-spring-boot-interview-questions-chennai",
            "/career-guides/react-frontend-interview-prep-chennai",
            "/career-guides/chennai-it-hubs-salary-commute-guide"
    );

    @Mock
    JobRepository jobRepository;

    @InjectMocks
    SeoRenderService seoRenderService;

    @InjectMocks
    SitemapService sitemapService;

    @Test
    void all17Phase2UrlsRenderUniqueSeoTitlesCanonicalsH1sAndJsonLd() {
        Job omrReactJob = new Job();
        omrReactJob.setId(501L);
        omrReactJob.setTitle("React JS Frontend Engineer");
        omrReactJob.setCompany("OMR Cloud Tech");
        omrReactJob.setLocation("OMR, Chennai");
        omrReactJob.setSalary("6-8 LPA");
        omrReactJob.setType("Full-time");
        omrReactJob.setTags(List.of("React", "JavaScript", "Fresher"));
        omrReactJob.setPostedAt(LocalDateTime.now().minusDays(1));
        omrReactJob.setExpiresAt(LocalDateTime.now().plusDays(30));
        omrReactJob.setActive(true);

        when(jobRepository.findActiveJobs()).thenReturn(List.of(omrReactJob));

        Set<String> seenTitles = new HashSet<>();
        Set<String> seenCanonicals = new HashSet<>();
        Pattern titlePattern = Pattern.compile("<title[^>]*>([^<]+)</title>");

        String sitemapXml = sitemapService.generateSitemapXml();
        assertTrue(sitemapXml.contains("https://shivanitech.in/career-guides</loc>"));

        for (String path : ALL_GROWTH_URLS) {
            SeoRenderService.RenderedPage rendered = seoRenderService.renderRoute(path);
            assertEquals(HttpStatus.OK, rendered.status(), "Expected 200 OK for " + path);
            String html = rendered.html();

            assertFalse(html.contains("&amp;amp;"), "Double-escaped HTML entity detected on " + path);
            Matcher tm = titlePattern.matcher(html);
            assertTrue(tm.find(), "Missing <title> for " + path);
            String title = tm.group(1).trim();
            assertFalse(title.isEmpty());
            assertTrue(seenTitles.add(title), "Duplicate <title> across SEO URLs: " + title);

            String expectedCanonical = "href=\"https://shivanitech.in" + path + "\"";
            assertTrue(html.contains(expectedCanonical), "Missing canonical " + expectedCanonical);
            assertTrue(seenCanonicals.add(expectedCanonical));

            assertTrue(html.contains("meta data-ssr-seo=\"true\" name=\"description\""), "Missing meta description for " + path);
            assertTrue(html.contains("index, follow"), "Expected indexable robots tag for " + path);
            assertTrue(html.contains("<h1>"), "Missing semantic H1 for " + path);
            assertTrue(html.contains("application/ld+json"), "Missing JSON-LD schema for " + path);
            assertTrue(html.contains("BreadcrumbList"), "Missing BreadcrumbList for " + path);
            assertTrue(html.contains("FAQPage"), "Missing FAQPage schema for " + path);
            assertTrue(sitemapXml.contains("https://shivanitech.in" + path + "</loc>"), "Missing sitemap URL: " + path);
        }

        // Verify IT jobs in Chennai hub includes salary table and skills section without double-escaping
        String itChennaiHtml = seoRenderService.renderRoute("/it-jobs-in-chennai").html();
        assertTrue(itChennaiHtml.contains("<table>"));
        assertTrue(itChennaiHtml.contains("Core Skills Employers Hire For"));

        // Verify corridor-tagged OMR job appears on both Chennai wide and OMR corridor SSR pages
        String chennaiHtml = seoRenderService.renderRoute("/jobs-in-chennai").html();
        String omrHtml = seoRenderService.renderRoute("/jobs-in-omr-chennai").html();
        assertTrue(chennaiHtml.contains("/jobs/501-react-js-frontend-engineer-omr-chennai"));
        assertTrue(omrHtml.contains("/jobs/501-react-js-frontend-engineer-omr-chennai"));
    }

    @Test
    void apiNoCacheFilterNormalizesWwwTrailingSlashAndLegacyPathsInOneHop() throws Exception {
        ApiNoCacheFilter filter = new ApiNoCacheFilter();
        MockHttpServletRequest req = new MockHttpServletRequest("GET", "/jobs/chennai/");
        req.setServerName("www.shivanitech.in");
        MockHttpServletResponse res = new MockHttpServletResponse();
        FilterChain chain = mock(FilterChain.class);

        filter.doFilter(req, res, chain);

        assertEquals(301, res.getStatus());
        assertEquals("https://shivanitech.in/jobs-in-chennai", res.getHeader("Location"));

        MockHttpServletRequest itLegacyReq = new MockHttpServletRequest("GET", "/jobs/it/");
        itLegacyReq.setServerName("shivanitech.in");
        MockHttpServletResponse itLegacyRes = new MockHttpServletResponse();
        filter.doFilter(itLegacyReq, itLegacyRes, chain);
        assertEquals(301, itLegacyRes.getStatus());
        assertEquals("https://shivanitech.in/it-jobs-in-chennai", itLegacyRes.getHeader("Location"));

        MockHttpServletRequest dashReq = new MockHttpServletRequest("GET", "/admin-dashboard");
        dashReq.setServerName("shivanitech.in");
        MockHttpServletResponse dashRes = new MockHttpServletResponse();
        filter.doFilter(dashReq, dashRes, chain);
        assertEquals("noindex, nofollow", dashRes.getHeader("X-Robots-Tag"));
    }
}
