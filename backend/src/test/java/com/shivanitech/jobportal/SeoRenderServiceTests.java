package com.shivanitech.jobportal;

import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.JobRepository;
import com.shivanitech.jobportal.service.SeoRenderService;
import com.shivanitech.jobportal.service.SitemapService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SeoRenderServiceTests {

    @Mock
    JobRepository jobRepository;

    @InjectMocks
    SeoRenderService seoRenderService;

    @InjectMocks
    SitemapService sitemapService;

    @Test
    void rendersDedicatedChennaiLandingPageWithExactSeoMetadataAndSchema() {
        Job chennaiReact = new Job();
        chennaiReact.setId(101L);
        chennaiReact.setTitle("React JS Developer");
        chennaiReact.setCompany("Shivani Partner Tech");
        chennaiReact.setLocation("Chennai");
        chennaiReact.setSalary("6 LPA");
        chennaiReact.setType("Full-time");
        chennaiReact.setTags(List.of("React", "TypeScript", "Frontend"));
        chennaiReact.setPostedAt(LocalDateTime.now().minusDays(2));
        chennaiReact.setExpiresAt(LocalDateTime.now().plusDays(30));
        chennaiReact.setActive(true);

        when(jobRepository.findActiveJobs()).thenReturn(List.of(chennaiReact));

        SeoRenderService.RenderedPage page = seoRenderService.renderRoute("/jobs-in-chennai");
        assertEquals(HttpStatus.OK, page.status());
        assertTrue(page.html().contains("Jobs in Chennai \u2013 Latest IT &amp; Fresher Jobs | Shivani Technologies"));
        assertTrue(page.html().contains("<h1>Latest Jobs in Chennai \u2013 Find Your Next Career Opportunity</h1>"));
        assertTrue(page.html().contains("href=\"https://shivanitech.in/jobs-in-chennai\""));
        assertTrue(page.html().contains("application/ld+json"));
        assertTrue(page.html().contains("FAQPage"));
        assertTrue(page.html().contains("/jobs/101-react-js-developer-chennai"));
    }

    @Test
    void rendersJobDetailWithValidSalaryAndExpiryAndReturnsGoneForExpiredJobs() {
        User emp = new User();
        emp.setId(5L);
        emp.setName("Hiring HR");

        Job activeJob = new Job();
        activeJob.setId(202L);
        activeJob.setTitle("Java Spring Boot Developer");
        activeJob.setCompany("Chennai Cloud Labs");
        activeJob.setLocation("Chennai");
        activeJob.setSalary("6-9 LPA");
        activeJob.setType("Full-time");
        activeJob.setEmployer(emp);
        activeJob.setTags(List.of("Java", "Spring Boot"));
        activeJob.setPostedAt(LocalDateTime.of(2026, 12, 20, 10, 0));
        activeJob.setExpiresAt(LocalDateTime.now().plusDays(20));
        activeJob.setActive(true);

        when(jobRepository.findById(202L)).thenReturn(Optional.of(activeJob));

        SeoRenderService.RenderedPage activeRes = seoRenderService.renderRoute("/jobs/202-java-spring-boot-developer-chennai");
        assertEquals(HttpStatus.OK, activeRes.status());
        assertTrue(activeRes.html().contains("\"@type\":\"JobPosting\""));
        assertTrue(activeRes.html().contains("\"minValue\":600000"));
        assertTrue(activeRes.html().contains("\"maxValue\":900000"));
        assertTrue(activeRes.html().contains("\"validThrough\":\""));
        assertTrue(activeRes.html().contains("\"Chennai Cloud Labs\""));

        Job expiredJob = new Job();
        expiredJob.setId(203L);
        expiredJob.setTitle("Old Role");
        expiredJob.setCompany("Past Co");
        expiredJob.setLocation("Chennai");
        expiredJob.setPostedAt(LocalDateTime.now().minusDays(60));
        expiredJob.setExpiresAt(LocalDateTime.now().minusDays(1));
        expiredJob.setActive(true);

        when(jobRepository.findById(203L)).thenReturn(Optional.of(expiredJob));
        SeoRenderService.RenderedPage expiredRes = seoRenderService.renderRoute("/jobs/203-old-role-chennai");
        assertEquals(HttpStatus.GONE, expiredRes.status());
        assertTrue(expiredRes.html().contains("noindex, nofollow"));
        assertFalse(expiredRes.html().contains("\"JobPosting\""));
    }

    @Test
    void sitemapIncludesDedicatedChennaiUrlsAndOnlyActiveJobs() {
        Job activeJob = new Job();
        activeJob.setId(301L);
        activeJob.setTitle("Backend Java Engineer");
        activeJob.setLocation("Chennai");
        activeJob.setPostedAt(LocalDateTime.of(2026, 12, 30, 9, 0));
        activeJob.setExpiresAt(LocalDateTime.now().plusDays(15));
        activeJob.setActive(true);

        when(jobRepository.findActiveJobs()).thenReturn(List.of(activeJob));

        String xml = sitemapService.generateSitemapXml();
        assertTrue(xml.contains("https://shivanitech.in/jobs-in-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/it-jobs-in-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/fresher-jobs-in-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/software-developer-jobs-in-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/react-developer-jobs-in-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/java-developer-jobs-in-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/work-from-home-jobs-in-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/jobs-in-omr-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/jobs-in-guindy-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/career-guides</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/career-guides/fresher-it-job-guide-chennai</loc>"));
        assertTrue(xml.contains("https://shivanitech.in/jobs/301-backend-java-engineer-chennai</loc>"));
    }

    @Test
    void rendersLocationHubAndCareerGuidePagesWithArticleAndBreadcrumbSchemas() {
        when(jobRepository.findActiveJobs()).thenReturn(List.of());

        SeoRenderService.RenderedPage omrPage = seoRenderService.renderRoute("/jobs-in-omr-chennai");
        assertEquals(HttpStatus.OK, omrPage.status());
        assertTrue(omrPage.html().contains("href=\"https://shivanitech.in/jobs-in-omr-chennai\""));
        assertTrue(omrPage.html().contains("Sholinganallur"));

        SeoRenderService.RenderedPage guidePage = seoRenderService.renderRoute("/career-guides/fresher-it-job-guide-chennai");
        assertEquals(HttpStatus.OK, guidePage.status());
        assertTrue(guidePage.html().contains("\"@type\":\"Article\""));
        assertTrue(guidePage.html().contains("BreadcrumbList"));
        assertTrue(guidePage.html().contains("FAQPage"));
    }
}
