package com.shivanitech.jobportal.service;

import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.SeoResearchArticle;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.ApplicationRepository;
import com.shivanitech.jobportal.repository.JobRepository;
import com.shivanitech.jobportal.repository.SeoResearchArticleRepository;
import com.shivanitech.jobportal.repository.TestResultRepository;
import com.shivanitech.jobportal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class ChennaiHiringReportService {

    private static final Pattern SALARY_NUM = Pattern.compile("(\\d+(?:\\.\\d+)?)");

    @Autowired(required = false)
    private JobRepository jobRepository;

    @Autowired(required = false)
    private UserRepository userRepository;

    @Autowired(required = false)
    private ApplicationRepository applicationRepository;

    @Autowired(required = false)
    private TestResultRepository testResultRepository;

    @Autowired(required = false)
    private SeoResearchArticleRepository articleRepository;

    public Map<String, Object> computeLiveHiringMetrics() {
        List<Job> activeJobs = (jobRepository != null) ? safeList(jobRepository.findActiveJobs()) : Collections.emptyList();
        List<User> allUsers = (userRepository != null) ? safeList(userRepository.findAll()) : Collections.emptyList();
        long verifiedEmployers = allUsers.stream()
                .filter(u -> u.getRole() == Role.EMPLOYER && Boolean.TRUE.equals(u.getIsApproved()))
                .count();
        long totalApps = (applicationRepository != null) ? safeCountApps() : 0L;
        long totalTests = (testResultRepository != null) ? safeList(testResultRepository.findAll()).size() : 0L;

        int chennaiCount = 0;
        int remoteCount = 0;
        int fresherTaggedCount = 0;
        Map<String, Integer> corridorCounts = new LinkedHashMap<>();
        corridorCounts.put("OMR / Sholinganallur", 0);
        corridorCounts.put("Guindy / Ekkatuthangal", 0);
        corridorCounts.put("Velachery / Taramani", 0);
        corridorCounts.put("T. Nagar / Central Chennai", 0);
        corridorCounts.put("Tambaram / MEPZ SEZ", 0);
        corridorCounts.put("Ambattur / Villivakkam", 0);
        corridorCounts.put("Chennai (Citywide)", 0);
        corridorCounts.put("Remote / Hybrid", 0);

        Map<String, Integer> typeCounts = new LinkedHashMap<>();
        Map<String, Integer> skillCounts = new HashMap<>();
        List<Double> annualLpaSamples = new ArrayList<>();

        for (Job job : activeJobs) {
            String loc = safeLower(job.getLocation());
            String title = safeLower(job.getTitle());
            String desc = safeLower(job.getDescription());
            String type = job.getType() != null && !job.getType().isBlank() ? job.getType().trim() : "Full-time";
            typeCounts.merge(type, 1, Integer::sum);

            if (loc.contains("chennai") || loc.contains("tamil nadu")) chennaiCount++;
            if (loc.contains("remote") || desc.contains("work from home")) remoteCount++;

            String tagsJoined = job.getTags() != null
                    ? job.getTags().stream().filter(Objects::nonNull).map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.joining(" "))
                    : "";
            if ((title + " " + tagsJoined + " " + desc).matches(".*\\b(fresher|entry|trainee|graduate|intern)\\b.*")) {
                fresherTaggedCount++;
            }

            if (loc.contains("omr") || loc.contains("sholinganallur") || loc.contains("siruseri") || loc.contains("tidel")) {
                corridorCounts.merge("OMR / Sholinganallur", 1, Integer::sum);
            } else if (loc.contains("guindy") || loc.contains("ekkatuthangal")) {
                corridorCounts.merge("Guindy / Ekkatuthangal", 1, Integer::sum);
            } else if (loc.contains("velachery") || loc.contains("taramani")) {
                corridorCounts.merge("Velachery / Taramani", 1, Integer::sum);
            } else if (loc.contains("t. nagar") || loc.contains("t nagar") || loc.contains("nungambakkam")) {
                corridorCounts.merge("T. Nagar / Central Chennai", 1, Integer::sum);
            } else if (loc.contains("tambaram") || loc.contains("mepz") || loc.contains("chromepet")) {
                corridorCounts.merge("Tambaram / MEPZ SEZ", 1, Integer::sum);
            } else if (loc.contains("ambattur") || loc.contains("villivakkam") || loc.contains("padi")) {
                corridorCounts.merge("Ambattur / Villivakkam", 1, Integer::sum);
            } else if (loc.contains("remote")) {
                corridorCounts.merge("Remote / Hybrid", 1, Integer::sum);
            } else if (loc.contains("chennai")) {
                corridorCounts.merge("Chennai (Citywide)", 1, Integer::sum);
            }

            if (job.getTags() != null) {
                for (String tag : job.getTags()) {
                    if (tag != null && !tag.isBlank()) {
                        skillCounts.merge(tag.trim(), 1, Integer::sum);
                    }
                }
            }

            Double lpa = parseAnnualLpa(job.getSalary());
            if (lpa != null && lpa > 0) {
                annualLpaSamples.add(lpa);
            }
        }

        List<Map<String, Object>> topSkills = skillCounts.entrySet().stream()
                .sorted(Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry::getKey))
                .limit(12)
                .map(e -> Map.<String, Object>of("skill", e.getKey(), "jobsCount", e.getValue()))
                .toList();

        Map<String, Object> salarySummary = new LinkedHashMap<>();
        salarySummary.put("sampleSizeWithSalary", annualLpaSamples.size());
        salarySummary.put("totalActiveJobs", activeJobs.size());
        if (!annualLpaSamples.isEmpty()) {
            double minLpa = annualLpaSamples.stream().mapToDouble(Double::doubleValue).min().orElse(0.0);
            double maxLpa = annualLpaSamples.stream().mapToDouble(Double::doubleValue).max().orElse(0.0);
            double avgLpa = annualLpaSamples.stream().mapToDouble(Double::doubleValue).average().orElse(0.0);
            salarySummary.put("minLpa", round2(minLpa));
            salarySummary.put("maxLpa", round2(maxLpa));
            salarySummary.put("averageLpa", round2(avgLpa));
        } else {
            salarySummary.put("minLpa", null);
            salarySummary.put("maxLpa", null);
            salarySummary.put("averageLpa", null);
        }

        Map<String, Object> metrics = new LinkedHashMap<>();
        metrics.put("generatedAt", LocalDateTime.now().toString());
        metrics.put("activeJobsCount", activeJobs.size());
        metrics.put("chennaiJobsCount", chennaiCount);
        metrics.put("remoteJobsCount", remoteCount);
        metrics.put("fresherTaggedCount", fresherTaggedCount);
        metrics.put("verifiedEmployersCount", verifiedEmployers);
        metrics.put("totalApplicationsCount", totalApps);
        metrics.put("completedSkillTestsCount", totalTests);
        metrics.put("corridorBreakdown", corridorCounts);
        metrics.put("jobTypeBreakdown", typeCounts);
        metrics.put("topSkills", topSkills);
        metrics.put("salaryBenchmark", salarySummary);
        metrics.put("methodologyNote",
                "Computed strictly from live active records in Shivani-db (MongoDB collections: jobs, User, applied_jobs, test-result) at request time.");
        return metrics;
    }

    public List<SeoResearchArticle> ensureDefaultArticlesSeeded() {
        if (articleRepository == null) {
            return defaultArticleTemplates();
        }
        List<SeoResearchArticle> defaults = defaultArticleTemplates();
        for (SeoResearchArticle template : defaults) {
            if (articleRepository.findBySlug(template.getSlug()).isEmpty()) {
                articleRepository.save(template);
            }
        }
        return articleRepository.findAll();
    }

    public List<SeoResearchArticle> getPublishedArticles() {
        if (articleRepository == null) {
            return defaultArticleTemplates().stream()
                    .filter(a -> "PUBLISHED".equalsIgnoreCase(a.getStatus()))
                    .toList();
        }
        ensureDefaultArticlesSeeded();
        return articleRepository.findPublished();
    }

    public Optional<SeoResearchArticle> getPublishedArticleBySlug(String slug) {
        if (slug == null || slug.isBlank()) return Optional.empty();
        if (articleRepository == null) {
            return defaultArticleTemplates().stream()
                    .filter(a -> slug.equals(a.getSlug()) && "PUBLISHED".equalsIgnoreCase(a.getStatus()))
                    .findFirst();
        }
        ensureDefaultArticlesSeeded();
        return articleRepository.findBySlug(slug.trim())
                .filter(a -> "PUBLISHED".equalsIgnoreCase(a.getStatus()));
    }

    public List<SeoResearchArticle> defaultArticleTemplates() {
        List<SeoResearchArticle> list = new ArrayList<>();

        SeoResearchArticle report2027 = new SeoResearchArticle();
        report2027.setSlug("chennai-it-hiring-report-2027");
        report2027.setCategory("Chennai Hiring Report");
        report2027.setTitle("Chennai IT Hiring Report 2027: Demand, Skills &amp; Salary Benchmarks | Shivani Technologies");
        report2027.setDescription("Original 2027 Chennai hiring data report analyzing active openings across OMR, Guindy, Velachery, Tambaram, Villivakkam, tech stacks, and verified salary bands.");
        report2027.setKeywords("Chennai IT Hiring Report 2027, Chennai IT salary trends 2027, fresher hiring data Chennai, Shivani Technologies");
        report2027.setH1("Chennai IT Jobs &amp; Salary Report 2027");
        report2027.setSummary("Live platform intelligence summarizing active Chennai technology demand, corridor distribution, top employer skills, and compensation transparency.");
        report2027.setReadTime("8 min read");
        report2027.setMethodology("Aggregated live from active non-expired employer postings, verified employer approvals, candidate assessment completions, and submitted applications stored in Shivani Technologies MongoDB.");
        report2027.setDataSources(List.of(
                "Shivani Technologies Active Job Postings Registry (MongoDB jobs collection)",
                "Verified Employer & Approval Registry (MongoDB User collection)",
                "Skill Assessment & Candidate Funnel Telemetry (applied_jobs, test-result)"
        ));
        report2027.setUseLivePlatformData(true);
        report2027.setStatus("IN_REVIEW"); // Requires explicit editorial approval & Admin publish click
        report2027.setAuthorName("Shivani Research Team");
        report2027.setSections(List.of(
                Map.of(
                        "heading", "1. Research Methodology &amp; Data Scope",
                        "points", List.of(
                                "Only active non-expired jobs with valid application deadlines are counted.",
                                "Compensation averages exclude undisclosed/non-numeric listings and report the exact numeric sample size.",
                                "Chennai corridors reflect employer-specified locations across OMR, Guindy, Velachery, T. Nagar, Tambaram, and Ambattur/Villivakkam."
                        )
                ),
                Map.of(
                        "heading", "2. Key Takeaways for Chennai Engineers &amp; Freshers",
                        "points", List.of(
                                "Java Spring Boot, React JS frontend UI, Full Stack, and QA automation lead active engineering demand.",
                                "Employers increasingly favor candidates with verified 20-question technical assessments alongside clean PDF resumes."
                        )
                )
        ));
        report2027.setFaqs(List.of(
                Map.of(
                        "question", "How are the Chennai IT Hiring Report 2027 figures collected?",
                        "answer", "All live job counts, skill frequency rankings, and salary benchmarks come directly from verified non-expired employer listings and candidate activity in Shivani Technologies."
                ),
                Map.of(
                        "question", "Can colleges and publications cite data from this report?",
                        "answer", "Yes. Career counselors, placement officers, and technical writers may reference the figures cleanly with attribution to shivanitech.in."
                )
        ));
        report2027.setRelatedLinks(List.of(
                Map.of("label", "Jobs in Chennai", "to", "/jobs-in-chennai"),
                Map.of("label", "OMR &amp; Sholinganallur", "to", "/jobs-in-omr-chennai"),
                Map.of("label", "Verified Employers", "to", "/companies")
        ));
        list.add(report2027);

        list.add(publishedGuide(
                "fresher-it-job-guide-chennai",
                "Fresher Career",
                "2027 Fresher Placement Preparation Guide: Chennai IT Roadmap | Shivani Technologies",
                "Complete preparation roadmap for 2025-2027 graduates targeting fresher software jobs in Chennai across OMR, Guindy, Tambaram, and Villivakkam.",
                "2027 Fresher Placement Preparation Guide, fresher IT jobs Chennai, off campus drives Chennai, Shivani Technologies",
                "2027 Fresher Placement Preparation Guide for Chennai IT Jobs",
                "Step-by-step preparation checklist covering ATS resumes, capstone projects, coding assessments, and fresher hiring hubs in Chennai.",
                "6 min read",
                "Editorial guidance validated against Chennai recruiter screening criteria, fresher assessment logs, and graduate hiring workflows.",
                List.of("Shivani Technologies Skill Assessment Curriculum", "Verified Chennai Fresher Employer Listings"),
                List.of(
                        Map.of("heading", "1. Core Technical Readiness &amp; Portfolio",
                                "points", List.of(
                                        "Target clean mastery of one primary stack (Core Java + Spring Boot OR JavaScript + React JS) alongside SQL.",
                                        "Host two complete projects on GitHub with live READMEs instead of generic template clones."
                                )),
                        Map.of("heading", "2. Screening &amp; Corridor Strategy",
                                "points", List.of(
                                        "Apply across Tambaram MEPZ, Guindy Tech Parks, Ambattur IT Park, Villivakkam, and OMR training teams.",
                                        "Complete a timed 20-question technical test on /test to back your resume with verified accuracy."
                                ))
                ),
                List.of(
                        Map.of("question", "What skills matter most for Chennai fresher placements in 2027?",
                                "answer", "Problem solving in Java or JavaScript, clean REST API understanding, SQL/MongoDB basics, Git, and practical capstone project explanations.")
                ),
                List.of(
                        Map.of("label", "Freshers Jobs in Chennai", "to", "/fresher-jobs-in-chennai"),
                        Map.of("label", "Tambaram MEPZ Hub", "to", "/jobs-in-tambaram-chennai"),
                        Map.of("label", "Take Skill Test", "to", "/test")
                )
        ));

        list.add(publishedGuide(
                "java-spring-boot-interview-questions-chennai",
                "Interview Prep",
                "Java Spring Boot Interview Guide for Chennai Developers | Shivani Technologies",
                "Practical Java 17+, Spring Boot, REST API, SQL/MongoDB, and JWT authentication interview questions with preparation exercises.",
                "Java Spring Boot Interview Guide, Java interview questions Chennai, backend developer prep, Shivani Technologies",
                "Java Spring Boot Interview Guide – Questions &amp; Practical Prep",
                "Focused interview preparation resource covering Java collections, streams, Spring Boot REST architecture, database indexing, and security.",
                "7 min read",
                "Curated from technical assessment benchmarks and production Spring Boot backend patterns used across Chennai IT teams.",
                List.of("Shivani Backend Assessment Question Bank", "Production Spring Boot Engineering Standards"),
                List.of(
                        Map.of("heading", "1. Core Java &amp; Concurrency Fundamentals",
                                "points", List.of(
                                        "Know HashMap internals, ConcurrentHashMap concurrency model, equals/hashCode rules, and Stream collectors.",
                                        "Practice Java 17 records, exception hierarchies, and clean immutable DTO modeling."
                                )),
                        Map.of("heading", "2. Spring Boot APIs, Databases &amp; Security",
                                "points", List.of(
                                        "Be ready to walk through stateless JWT auth filters, validation error handlers, and REST idempotency.",
                                        "Understand indexing, query plans, N+1 avoidance, and connection pool tuning."
                                ))
                ),
                List.of(
                        Map.of("question", "What practical exercises help pass Chennai Java rounds?",
                                "answer", "Build a complete Spring Boot service with authentication, paginated search, repository tests, and clean OpenAPI/JSON validation.")
                ),
                List.of(
                        Map.of("label", "Java Developer Jobs Chennai", "to", "/java-developer-jobs-in-chennai"),
                        Map.of("label", "Take Java Assessment", "to", "/test")
                )
        ));

        list.add(publishedGuide(
                "react-frontend-interview-prep-chennai",
                "Interview Prep",
                "React Developer Career Roadmap – Chennai &amp; Frontend Prep | Shivani Technologies",
                "Complete React developer roadmap covering hooks, state architecture, performance optimization, portfolio builds, and Chennai frontend interviews.",
                "React Developer Career Roadmap Chennai, React JS interview guide, frontend engineer jobs Chennai, Shivani Technologies",
                "React Developer Career Roadmap – Chennai",
                "Actionable frontend preparation guide covering React hooks, machine coding rounds, Core Web Vitals, and Chennai frontend hiring.",
                "6 min read",
                "Aligned with modern React 19 UI engineering workflows and recruiter evaluation rubrics for Chennai SaaS and product teams.",
                List.of("Frontend &amp; React Assessment Bank", "Modern Web Performance &amp; Core Web Vitals Standards"),
                List.of(
                        Map.of("heading", "1. Hooks, Lifecycle &amp; Clean State",
                                "points", List.of(
                                        "Explain effect cleanup, stale closures, controlled forms, and avoiding redundant effects.",
                                        "Build real UI patterns: debounced search filters, accessible drawers, and optimistic save/apply buttons."
                                )),
                        Map.of("heading", "2. Speed, SEO &amp; Production Readiness",
                                "points", List.of(
                                        "Master route-level code splitting, WebP image sizing, semantic H1-H3 structure, and schema/meta hygiene."
                                ))
                ),
                List.of(
                        Map.of("question", "What portfolio projects impress Chennai React interviewers?",
                                "answer", "Real responsive web applications using live REST APIs, URL filter sync, fast load performance, and accessible forms.")
                ),
                List.of(
                        Map.of("label", "React Developer Jobs Chennai", "to", "/react-developer-jobs-in-chennai"),
                        Map.of("label", "Jobs in OMR Chennai", "to", "/jobs-in-omr-chennai")
                )
        ));

        return list;
    }

    private SeoResearchArticle publishedGuide(
            String slug,
            String category,
            String title,
            String description,
            String keywords,
            String h1,
            String summary,
            String readTime,
            String methodology,
            List<String> sources,
            List<Map<String, Object>> sections,
            List<Map<String, String>> faqs,
            List<Map<String, String>> relatedLinks
    ) {
        SeoResearchArticle a = new SeoResearchArticle();
        a.setSlug(slug);
        a.setCategory(category);
        a.setTitle(title);
        a.setDescription(description);
        a.setKeywords(keywords);
        a.setH1(h1);
        a.setSummary(summary);
        a.setReadTime(readTime);
        a.setMethodology(methodology);
        a.setDataSources(sources);
        a.setSections(sections);
        a.setFaqs(faqs);
        a.setRelatedLinks(relatedLinks);
        a.setStatus("PUBLISHED");
        a.setAuthorName("Shivani Editorial Team");
        a.setReviewerName("SEO &amp; Technical Lead");
        a.setPublishedAt(LocalDate.of(2026, 12, 31).atStartOfDay());
        return a;
    }

    private Double parseAnnualLpa(String salaryText) {
        if (salaryText == null || salaryText.isBlank()) return null;
        String cleaned = salaryText.replace(",", "").toLowerCase(Locale.ROOT);
        Matcher m = SALARY_NUM.matcher(cleaned);
        List<Double> nums = new ArrayList<>();
        while (m.find()) {
            try {
                nums.add(Double.parseDouble(m.group(1)));
            } catch (NumberFormatException ignored) {
            }
        }
        if (nums.isEmpty()) return null;
        double avg = nums.size() >= 2 ? (nums.get(0) + nums.get(1)) / 2.0 : nums.get(0);
        if (cleaned.contains("month") || cleaned.contains("/mo") || cleaned.contains(" pm")) {
            return (avg * 12.0) / 100000.0;
        }
        if (cleaned.contains("lpa") || cleaned.contains("lac") || cleaned.contains("lakh")) {
            return avg;
        }
        if (avg >= 100000) {
            return avg / 100000.0;
        }
        return avg;
    }

    private long safeCountApps() {
        try {
            return applicationRepository.count();
        } catch (Exception e) {
            return 0L;
        }
    }

    private <T> List<T> safeList(List<T> input) {
        return input != null ? input : Collections.emptyList();
    }

    private String safeLower(String val) {
        return val != null ? val.toLowerCase(Locale.ROOT) : "";
    }

    private double round2(double val) {
        return Math.round(val * 100.0) / 100.0;
    }
}
