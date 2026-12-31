package com.shivanitech.jobportal.service;

import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.SeoResearchArticle;
import com.shivanitech.jobportal.repository.JobRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Service
public class SeoRenderService {

    public static final String SITE_URL = "https://shivanitech.in";
    private static final String ORG_LOGO = SITE_URL + "/logo.png";
    private static final String SSR_HEAD_START = "<!-- SSR_SEO_START -->";
    private static final String SSR_HEAD_END = "<!-- SSR_SEO_END -->";
    private static final String ROOT_DIV = "<div id=\"root\"></div>";
    private static final Pattern NUMBER_PATTERN = Pattern.compile("(\\d+(?:\\.\\d+)?)");

    private static final String FALLBACK_HTML = """
            <!doctype html>
            <html lang="en">
              <head>
                <meta charset="UTF-8" />
                %s
                <title>Shivani Technologies</title>
                %s
              </head>
              <body>
                %s
              </body>
            </html>
            """.formatted(SSR_HEAD_START, SSR_HEAD_END, ROOT_DIV);

    @Autowired(required = false)
    private JobRepository jobRepository;

    @Autowired(required = false)
    private ChennaiHiringReportService hiringReportService;

    private volatile String cachedTemplate;

    public record RenderedPage(HttpStatus status, String html) {}

    private record FaqItem(String question, String answer) {}

    private record LandingSeoConfig(
            String slug,
            String title,
            String description,
            String keywords,
            String h1,
            String intro,
            String salarySummary,
            String hubsSummary,
            List<FaqItem> faqs
    ) {}

    private static final List<LandingSeoConfig> CHENNAI_LANDING_PAGES = List.of(
            new LandingSeoConfig(
                    "jobs-in-chennai",
                    "Jobs in Chennai \u2013 Latest IT & Fresher Jobs | Shivani Technologies",
                    "Find the latest jobs in Chennai at Shivani Technologies. Explore IT jobs, fresher vacancies, software developer opportunities and apply for relevant openings.",
                    "Jobs in Chennai, Latest Jobs in Chennai, IT Jobs in Chennai, Freshers Jobs in Chennai, Software Jobs in Chennai, Shivani Technologies",
                    "Latest Jobs in Chennai \u2013 Find Your Next Career Opportunity",
                    "Explore verified IT jobs, fresher graduate vacancies, software developer roles, and direct employer hiring across Chennai.",
                    "Fresher packages typically start at 3 to 5.5 LPA while experienced engineers earn 6 to 24+ LPA across Chennai product firms and IT parks.",
                    "Hiring hubs include OMR, Sholinganallur, Guindy, Tidel Park, Ambattur, Villivakkam, and hybrid teams across Chennai.",
                    List.of(
                            new FaqItem("How do I apply for the latest jobs in Chennai on Shivani Technologies?",
                                    "Create a free job seeker profile, upload your updated resume, take a skill assessment if desired, and click Apply Now on any matching Chennai opening."),
                            new FaqItem("Are fresher and experienced vacancies both listed in Chennai?",
                                    "Yes. Employers post entry-level fresher roles alongside mid-level and senior software, React, Java, QA, cloud, and analyst openings in Chennai."),
                            new FaqItem("How can I verify that Chennai job listings are active?",
                                    "Every listing tracks an explicit application deadline and expires automatically once past its closing date, keeping search results current.")
                    )
            ),
            new LandingSeoConfig(
                    "it-jobs-in-chennai",
                    "IT Jobs in Chennai (2027) \u2013 Latest Software, Cloud & QA Roles | Shivani Technologies",
                    "Explore verified IT jobs in Chennai across software development, Java, React, Python, QA testing, cloud, and DevOps teams. Apply directly on Shivani Technologies.",
                    "IT Jobs in Chennai, IT Companies in Chennai Hiring, Software Jobs Chennai, Tech Jobs in Chennai, Fresher IT Jobs Chennai, Cloud & QA Jobs Chennai",
                    "IT Jobs in Chennai \u2013 Latest Software, Testing & Tech Openings",
                    "Connect directly with verified Chennai IT employers hiring software engineers, Java & React developers, Python engineers, QA specialists, and cloud teams across OMR, Guindy, Velachery, and Ambattur.",
                    "Entry-level Chennai IT packages range from 3.2 to 6 LPA; mid-to-senior cloud, backend, and full-stack engineers earn 8 to 28+ LPA across product and enterprise teams.",
                    "Major Chennai technology corridors include OMR IT Expressway, Siruseri SIPCOT, Guindy Olympia Tech Park, Velachery, Tidel Park, MEPZ Tambaram, and Ambattur.",
                    List.of(
                            new FaqItem("Which IT skills are most in demand for IT jobs in Chennai?",
                                    "Chennai IT companies actively hire for Java, Spring Boot, React JS, Full Stack MERN, Python, SQL/MongoDB, AWS/Azure cloud, and Playwright/Selenium QA automation."),
                            new FaqItem("How do freshers and experienced engineers get shortlisted faster?",
                                    "Upload an ATS-friendly PDF resume and complete a timed 20-question technical skill assessment on /test to surface verified coding scores directly to recruiters."),
                            new FaqItem("Which Chennai tech corridors offer the highest concentration of IT jobs?",
                                    "OMR & Sholinganallur (Tidel Park to Siruseri), Guindy & Ekkatuthangal, Velachery, Tambaram MEPZ SEZ, and Ambattur IT Parks host most technology hiring."),
                            new FaqItem("Is applying for IT jobs in Chennai free on Shivani Technologies?",
                                    "Yes. Profile creation, skill assessments, resume uploads, and direct job applications are completely free for candidates.")
                    )
            ),
            new LandingSeoConfig(
                    "fresher-jobs-in-chennai",
                    "Freshers Jobs in Chennai \u2013 Entry-Level IT & Graduate Roles | Shivani Technologies",
                    "Kickstart your career with verified freshers jobs in Chennai. Browse entry-level developer, trainee engineer, QA, and graduate IT roles on Shivani Technologies.",
                    "Freshers Jobs in Chennai, Off Campus Jobs Chennai, Entry Level IT Jobs Chennai, Graduate Trainee Engineer Chennai, Shivani Technologies",
                    "Freshers Jobs in Chennai \u2013 Entry-Level & Graduate Opportunities",
                    "Start your software and IT career with entry-level roles tailored for recent B.E/B.Tech, BCA, MCA, and B.Sc graduates in Chennai.",
                    "Freshers in Chennai typically start between 2.8 and 5.5 LPA based on technical assessment performance, internships, and core project skills.",
                    "Training and onboarding hubs span Guindy, T. Nagar, Tambaram, Ambattur, Villivakkam, and OMR software campuses.",
                    List.of(
                            new FaqItem("Can freshers apply without prior industry work experience?",
                                    "Yes. Entry-level listings prioritize foundational coding skills, academic projects, internships, and technical assessment scores."),
                            new FaqItem("How can freshers stand out to Chennai employers?",
                                    "Upload a clean PDF resume mentioning real GitHub projects and complete a domain skill test to rank higher during recruiter screening.")
                    )
            ),
            new LandingSeoConfig(
                    "software-developer-jobs-in-chennai",
                    "Software Developer Jobs in Chennai \u2013 Full Stack & Backend | Shivani Technologies",
                    "Browse verified software developer jobs in Chennai for full stack, backend, frontend, and mobile app engineers. Check salary ranges and apply directly.",
                    "Software Developer Jobs in Chennai, Software Engineer Jobs Chennai, Full Stack Developer Chennai, Application Developer Chennai",
                    "Software Developer Jobs in Chennai \u2013 Engineering Openings",
                    "Discover software engineering roles across web, backend APIs, microservices, mobile applications, and enterprise platforms in Chennai.",
                    "Software developers in Chennai earn 4 to 8 LPA with 0-2 years of experience and 9 to 26+ LPA at senior product engineering levels.",
                    "SaaS startups and global engineering centers operate across Tidel Park, Perungudi, Sholinganallur, Guindy, and Porur IT Park.",
                    List.of(
                            new FaqItem("What stacks do software developer roles in Chennai cover?",
                                    "Employers hire across Java Spring Boot, React JS, Node.js, Python Django/FastAPI, .NET, and mobile frameworks like React Native and Android."),
                            new FaqItem("Does registration cost anything for software developers?",
                                    "No. Creating a seeker profile, taking domain assessments, and applying to jobs on Shivani Technologies is completely free.")
                    )
            ),
            new LandingSeoConfig(
                    "react-developer-jobs-in-chennai",
                    "React JS Developer Jobs in Chennai \u2013 Frontend Careers | Shivani Technologies",
                    "Apply to React JS developer jobs in Chennai with verified startups and IT teams. Compare experience levels, compensation, and apply online in minutes.",
                    "React JS Developer Jobs in Chennai, React Developer Jobs Chennai, Frontend Developer Chennai, UI Engineer React Chennai",
                    "React JS Developer Jobs in Chennai \u2013 Frontend Openings",
                    "Explore frontend developer roles focused on React 18/19, TypeScript, Tailwind CSS, REST/GraphQL APIs, and responsive web performance in Chennai.",
                    "React developers in Chennai typically earn 3.5 to 7 LPA at junior level and 8 to 20 LPA for senior UI architecture and TypeScript expertise.",
                    "Frontend hiring teams span Chennai product startups in OMR/Taramani, SaaS studios in Nungambakkam/Guindy, and hybrid remote squads.",
                    List.of(
                            new FaqItem("What skills are expected for React JS roles in Chennai?",
                                    "Recruiters look for modern React hooks, component architecture, TypeScript/JavaScript ES6+, state management, REST integration, and responsive CSS."),
                            new FaqItem("Can I showcase my frontend skills before applying?",
                                    "Yes. You can complete the Frontend & React skill test under Skill Assessments to validate your fundamentals.")
                    )
            ),
            new LandingSeoConfig(
                    "java-developer-jobs-in-chennai",
                    "Java Developer Jobs in Chennai \u2013 Spring Boot & Backend | Shivani Technologies",
                    "Discover verified Java developer jobs in Chennai covering Core Java, Spring Boot, Microservices, REST APIs, and database engineering on Shivani Technologies.",
                    "Java Developer Jobs in Chennai, Spring Boot Jobs Chennai, Backend Java Engineer Chennai, Full Stack Java Chennai",
                    "Java Developer Jobs in Chennai \u2013 Spring Boot & Backend Roles",
                    "Apply to verified backend and full-stack Java engineering vacancies utilizing Java 17+, Spring Boot, MongoDB/SQL, and cloud deployments in Chennai.",
                    "Java developers in Chennai earn 4 to 7.5 LPA for 0-2 years of experience and 9 to 25+ LPA for Spring Boot microservices engineers.",
                    "Enterprise Java teams hire across Sholinganallur ELCOT, Siruseri, DLF IT Park Porur, Guindy, and Ambattur tech corridors.",
                    List.of(
                            new FaqItem("Which Java technologies appear most in Chennai interviews?",
                                    "Core Java 17+, OOP design, Spring Boot, RESTful microservices, SQL/MongoDB optimization, and Git workflows are tested consistently."),
                            new FaqItem("Are Java fresher vacancies included?",
                                    "Yes. Both entry-level Java trainee positions and experienced backend developer roles appear as verified employers publish openings.")
                    )
            ),
            new LandingSeoConfig(
                    "full-stack-developer-jobs-in-chennai",
                    "Full Stack Developer Jobs in Chennai \u2013 MERN & Java | Shivani Technologies",
                    "Browse verified Full Stack Developer jobs in Chennai spanning React + Node.js (MERN), Java Spring Boot + React, TypeScript, and SQL/MongoDB. Apply directly.",
                    "Full Stack Developer Jobs in Chennai, MERN Stack Jobs Chennai, Java Full Stack Developer Chennai, Web Developer Jobs Chennai",
                    "Full Stack Developer Jobs in Chennai \u2013 Frontend & Backend Roles",
                    "Connect with Chennai SaaS startups and product engineering teams hiring full-stack developers skilled in React JS, Node.js, Java Spring Boot, and REST APIs.",
                    "Full Stack developers in Chennai typically earn 4 to 7.5 LPA at junior levels and 9 to 25+ LPA across SaaS and product engineering companies.",
                    "Hiring teams span OMR Taramani startups, Olympia Tech Park Guindy, Velachery, Ambattur IT Parks, and hybrid remote teams.",
                    List.of(
                            new FaqItem("What tech stacks dominate Full Stack Developer jobs in Chennai?",
                                    "MERN (MongoDB, Express, React, Node.js) and Java Spring Boot paired with React JS, TypeScript, and Docker/AWS are top full-stack requirements."),
                            new FaqItem("Can freshers qualify for Full Stack roles in Chennai?",
                                    "Yes, provided candidates present two deployed full-stack projects with clean APIs, authentication, and responsive UI.")
                    )
            ),
            new LandingSeoConfig(
                    "python-developer-jobs-in-chennai",
                    "Python Developer Jobs in Chennai \u2013 Django, FastAPI & AI | Shivani Technologies",
                    "Explore verified Python Developer jobs in Chennai across Django, FastAPI, backend APIs, automation, data engineering, and machine learning teams.",
                    "Python Developer Jobs in Chennai, Django Jobs Chennai, FastAPI Developer Chennai, Python Automation Jobs Chennai",
                    "Python Developer Jobs in Chennai \u2013 Backend, Data & AI Roles",
                    "Discover software engineering, backend API, data pipeline, and automation vacancies using Python 3, Django, FastAPI, PostgreSQL, and cloud tools in Chennai.",
                    "Python developers in Chennai earn 3.5 to 7 LPA at entry levels and 8.5 to 24+ LPA in backend, data platform, and AI/ML roles.",
                    "Python product engineering and analytics offices operate across Tidel Park, Sholinganallur, Guindy, Porur, and T. Nagar.",
                    List.of(
                            new FaqItem("Which Python frameworks help shortlist faster in Chennai?",
                                    "Django, FastAPI, Flask REST APIs, Pandas/SQL data workflows, PyTest automation, and Docker deployment are widely requested."),
                            new FaqItem("Are Python roles available for freshers and data analysts?",
                                    "Yes. Junior Python programmer, QA automation scripting, and data engineering trainee openings accept skilled freshers.")
                    )
            ),
            new LandingSeoConfig(
                    "software-testing-jobs-in-chennai",
                    "Software Testing & QA Jobs in Chennai \u2013 Manual & Automation | Shivani Technologies",
                    "Find verified Software Testing, QA Engineer, Selenium, Playwright, and API Automation Testing jobs in Chennai for freshers and experienced QA engineers.",
                    "Software Testing Jobs in Chennai, QA Automation Jobs Chennai, Selenium Tester Jobs Chennai, Manual Testing Jobs Fresher Chennai",
                    "Software Testing & QA Jobs in Chennai \u2013 Manual & Automation Openings",
                    "Browse verified QA Tester, SDET, Selenium/Playwright Automation, and Performance Testing openings across Chennai IT companies and enterprise QA centers.",
                    "QA engineers in Chennai earn 3 to 5.5 LPA for manual/fresher testing and 7 to 19+ LPA for Java/Python automation SDET roles.",
                    "Large QA & software testing teams hire in Siruseri SIPCOT, MEPZ Tambaram, Guindy, ELCOT Sholinganallur, and Ambattur.",
                    List.of(
                            new FaqItem("What skills are needed for Software Testing jobs in Chennai?",
                                    "Manual test case design, API testing (Postman/RestAssured), SQL verification, plus Selenium, Playwright, or Cypress automation increase interview callbacks."),
                            new FaqItem("Do freshers get hired directly into Chennai QA testing roles?",
                                    "Yes. Many enterprise delivery centers along OMR and Tambaram hire QA trainees with solid Java or Python scripting fundamentals.")
                    )
            ),
            new LandingSeoConfig(
                    "work-from-home-jobs-in-chennai",
                    "Work From Home Jobs in Chennai \u2013 Remote & Hybrid IT Roles | Shivani Technologies",
                    "Find verified work from home jobs in Chennai and flexible hybrid IT opportunities for developers, analysts, HR, and support engineers.",
                    "Work From Home Jobs in Chennai, Remote Jobs Chennai, Hybrid IT Jobs Chennai, WFH Software Jobs India",
                    "Work From Home Jobs in Chennai \u2013 Remote & Hybrid Openings",
                    "Explore remote-friendly and flexible hybrid IT roles based in Chennai or open across India with verified hiring partners.",
                    "Remote and hybrid IT packages depend on skill stack and experience, typically ranging from 3.5 LPA for entry-level roles to 22+ LPA for senior engineers.",
                    "Verified Chennai employers offer both fully remote India roles and hybrid office schedules around Guindy, OMR, and central Chennai.",
                    List.of(
                            new FaqItem("How do remote and hybrid Chennai listings show work location?",
                                    "Remote openings include Remote work mode and Structured JobPosting TELECOMMUTE metadata so you can filter them reliably."),
                            new FaqItem("Can freshers apply for work from home roles?",
                                    "Some trainee, support, frontend, and content-tech teams accept freshers for remote or hybrid onboarding; check each role's eligibility section.")
                    )
            ),
            new LandingSeoConfig(
                    "jobs-in-omr-chennai",
                    "IT & Software Jobs in OMR Sholinganallur, Chennai | Shivani Technologies",
                    "Explore IT, React, Java, QA, and fresher jobs along OMR, Sholinganallur, Taramani, Tidel Park, and Siruseri SIPCOT in Chennai.",
                    "Jobs in OMR Chennai, IT Jobs in Sholinganallur, Tidel Park Jobs Chennai, Siruseri SIPCOT Jobs, Shivani Technologies",
                    "Jobs in OMR & Sholinganallur, Chennai \u2013 IT Corridor Openings",
                    "Discover verified software, cloud, and fresher vacancies across Chennai's premier OMR IT Expressway (Tidel Park to Siruseri SIPCOT).",
                    "OMR product companies and IT services campuses offer 3.5 to 6 LPA for freshers and 8 to 28+ LPA for experienced Java, React, and full-stack engineers.",
                    "Key parks: Tidel Park, Taramani Tech Park, Perungudi, ELCOT Sholinganallur, Navalur, and Siruseri SIPCOT. Transit via OMR Expressway, Taramani/Tiruvanmiyur MRTS, and MTC buses.",
                    List.of(
                            new FaqItem("Which companies and tech stacks hire most along OMR Chennai?",
                                    "SaaS startups, fintech engineering centers, and global IT delivery campuses along OMR hire heavily for React JS, Java Spring Boot, cloud, and QA automation."),
                            new FaqItem("Are fresher IT jobs available near Sholinganallur and Taramani?",
                                    "Yes. Both graduate trainee roles and entry-level developer openings are published for OMR campuses and hybrid Chennai squads.")
                    )
            ),
            new LandingSeoConfig(
                    "jobs-in-t-nagar-chennai",
                    "Jobs in T. Nagar, Chennai \u2013 IT, HR & Software Roles | Shivani Technologies",
                    "Find verified IT, software, HR, finance, and office career openings in T. Nagar, Nungambakkam, and central Chennai on Shivani Technologies.",
                    "Jobs in T Nagar Chennai, IT Jobs Central Chennai, Nungambakkam Software Jobs, Office Jobs T Nagar",
                    "Jobs in T. Nagar & Central Chennai \u2013 Career Opportunities",
                    "Browse verified software, digital, HR, business analytics, and corporate positions in T. Nagar, Nungambakkam, Kodambakkam, and Anna Salai.",
                    "Central Chennai studios and agencies offer 3 to 5.5 LPA for freshers and 6 to 18+ LPA for experienced developers, recruiters, and analysts.",
                    "Located minutes from Mambalam Suburban Railway Station, Teynampet & Nandanam Blue Line Metro stations, and Anna Salai bus corridors.",
                    List.of(
                            new FaqItem("What kinds of jobs are common around T. Nagar and Nungambakkam?",
                                    "Central Chennai hubs host web/mobile studios, HR recruitment firms, SaaS marketing/sales teams, financial advisories, and mid-size IT offices."),
                            new FaqItem("Is commuting to T. Nagar easy via public transit?",
                                    "Yes. Mambalam Suburban station and nearby Metro stations connect Tambaram, Guindy, and Villivakkam commuters within 25 to 40 minutes.")
                    )
            ),
            new LandingSeoConfig(
                    "jobs-in-velachery-chennai",
                    "IT & Software Jobs in Velachery, Chennai | Shivani Technologies",
                    "Apply for verified software developer, QA, React, Java, and analytics jobs in Velachery and Taramani Link Road, Chennai.",
                    "Jobs in Velachery Chennai, Software Jobs Velachery, IT Hiring Velachery Taramani, Tech Jobs South Chennai",
                    "Jobs in Velachery, Chennai \u2013 Tech & Corporate Openings",
                    "Explore software development, testing, support, and analyst roles in Velachery with rapid access to Taramani and Guindy tech parks.",
                    "Velachery product startups and IT teams offer 3.2 to 6 LPA for freshers and 7 to 22 LPA for mid-senior frontend, backend, and analytics engineers.",
                    "Easy commute access via Velachery MRTS Terminus, Vijayanagar bus terminus, Taramani Link Road, and Guindy Metro interchange.",
                    List.of(
                            new FaqItem("Why do Chennai job seekers target Velachery?",
                                    "Velachery sits right at the junction of Guindy and OMR/Taramani tech corridors while offering strong residential connectivity and startup offices."),
                            new FaqItem("Are internship and fresher jobs listed around Velachery?",
                                    "Yes. Startups around Velachery and Taramani Link Road regularly recruit React, Java, and QA interns alongside full-time hires.")
                    )
            ),
            new LandingSeoConfig(
                    "jobs-in-guindy-chennai",
                    "IT, Engineering & Fresher Jobs in Guindy, Chennai | Shivani Technologies",
                    "Explore verified IT, software, enterprise engineering, and fresher jobs in Guindy, Olympia Tech Park, and Ekkatuthangal, Chennai.",
                    "Jobs in Guindy Chennai, Olympia Tech Park Jobs, Ekkatuthangal IT Jobs, Guindy Industrial Estate Hiring",
                    "Jobs in Guindy & Ekkatuthangal, Chennai \u2013 Verified Openings",
                    "Connect with verified software firms, enterprise IT offices, and product teams located across Guindy Industrial Estate, Olympia Tech Park, and Ekkatuthangal.",
                    "Guindy roles pay 3.5 to 6.5 LPA at entry level and 8 to 25+ LPA for experienced Java, React, cloud, and engineering specialists.",
                    "Directly served by Guindy Metro, Ekkatuthangal Metro, Guindy Suburban Railway Station, and Kathipara Flyover expressway links.",
                    List.of(
                            new FaqItem("Which major tech parks are in Guindy?",
                                    "Olympia Tech Park, Tamarai Tech Park, Guindy Industrial Estate, and nearby Ekkatuthangal hubs host dozens of software, fintech, and IT services employers."),
                            new FaqItem("Can freshers attend direct hiring drives in Guindy?",
                                    "Yes. Many Guindy IT employers shortlist directly from online applications paired with completed skill assessments.")
                    )
            ),
            new LandingSeoConfig(
                    "jobs-in-tambaram-chennai",
                    "Fresher & IT Jobs in Tambaram & GST Road, Chennai | Shivani Technologies",
                    "Find verified fresher IT jobs, software developer openings, MEPZ SEZ tech roles, and graduate jobs in Tambaram, Chromepet, and Perungalathur.",
                    "Jobs in Tambaram Chennai, MEPZ Tambaram IT Jobs, Fresher Jobs Tambaram, GST Road Software Jobs Chennai",
                    "Jobs in Tambaram & GST Road, Chennai \u2013 Graduate & IT Roles",
                    "Browse verified fresher and experienced openings across Tambaram, MEPZ SEZ, Pallavaram, Chromepet, and Perungalathur IT gateways.",
                    "Tambaram and MEPZ openings offer 2.8 to 5.5 LPA for freshers and 6 to 18+ LPA for Java, full-stack, QA, and cloud delivery engineers.",
                    "Connected directly via Tambaram Railway Junction, GST Road Suburban trains, Perungalathur gateway, and Shriram Gateway IT Park.",
                    List.of(
                            new FaqItem("Does Tambaram have major IT and SEZ employers?",
                                    "Yes. MEPZ SEZ Tambaram, Shriram The Gateway SEZ (Perungalathur), and GST Road software centers employ thousands of Java, QA, and support engineers."),
                            new FaqItem("Is Tambaram suitable for 2025/2026 Chennai freshers?",
                                    "Yes. South Chennai colleges feed directly into MEPZ and GST Road graduate trainee hiring, making Tambaram one of Chennai's top fresher corridors.")
                    )
            ),
            new LandingSeoConfig(
                    "jobs-in-ambattur-villivakkam-chennai",
                    "IT & Office Jobs in Ambattur, Villivakkam & Padi, Chennai | Shivani Technologies",
                    "Explore verified IT, software, backend, BPO, HR, and fresher jobs in Ambattur Industrial Estate, Villivakkam, and Padi, Chennai.",
                    "Jobs in Ambattur Chennai, Jobs in Villivakkam Chennai, Kochar Jade IT Park Jobs, India Land Tech Park Ambattur",
                    "Jobs in Ambattur, Villivakkam & Padi, Chennai \u2013 Tech & Corporate Roles",
                    "Discover verified IT, full-stack engineering, software support, HR, and corporate vacancies across North-West Chennai (Villivakkam HQ corridor, Padi, and Ambattur IT Parks).",
                    "Ambattur & Villivakkam roles offer 3 to 5.5 LPA for freshers and 6.5 to 20 LPA for experienced software, QA, and enterprise operations talent.",
                    "Includes Shivani Technologies HQ in Villivakkam (DL Complex, MTH Road), Kochar Jade, One IndiaBulls / India Land Tech Park, Ambattur & Villivakkam rail stations.",
                    List.of(
                            new FaqItem("Which IT parks operate in Ambattur near Villivakkam?",
                                    "India Land Tech Park, Kochar Jade IT Park, One IndiaBulls Park, and Ambattur Industrial Estate host software, SaaS, fintech, and ITES teams."),
                            new FaqItem("Where is Shivani Technologies located in Chennai?",
                                    "Our office is located at Old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam, Chennai - 600049.")
                    )
            )
    );

    private record CareerGuideMeta(
            String slug,
            String category,
            String title,
            String description,
            String keywords,
            String h1,
            String summary,
            String readTime,
            String datePublished,
            List<String> keySections,
            List<FaqItem> faqs
    ) {}

    private static final List<CareerGuideMeta> CAREER_GUIDES = List.of(
            new CareerGuideMeta(
                    "fresher-it-job-guide-chennai",
                    "Fresher Career",
                    "2026 Fresher IT Job Guide in Chennai: Resume, Salary & Off-Campus Roadmap",
                    "Complete step-by-step guide for 2024-2026 graduates to land a fresher software job in Chennai across OMR, Guindy, Tambaram, and Villivakkam.",
                    "Fresher IT Job Guide Chennai, off campus drives Chennai 2026, fresher software salary Chennai, Shivani Technologies",
                    "2026 Fresher Guide: How to Land Your First IT Job in Chennai",
                    "Practical preparation roadmap covering ATS resume formatting, portfolio projects, realistic Chennai fresher salary bands (2.8-5.5 LPA), and assessment strategy.",
                    "6 min read",
                    "2026-12-28",
                    List.of(
                            "Build a 1-page technical resume tailored to Java, React, or Full Stack roles with measurable project outcomes.",
                            "Complete 2 deployed capstone projects (REST API + database + live UI) instead of static textbook templates.",
                            "Target both enterprise centers (OMR, Guindy, MEPZ Tambaram) and growing studios in Velachery, Ambattur, and Villivakkam.",
                            "Verify coding accuracy through timed 20-question Skill Assessments on /test before applying."
                    ),
                    List.of(
                            new FaqItem("What is the starting fresher IT salary in Chennai in 2026?",
                                    "Verified IT services and growing product teams typically start freshers between 2.8 and 5.5 LPA depending on stack, coding assessment performance, and internships."),
                            new FaqItem("Do freshers need paid placement courses to get hired?",
                                    "No. Strong core fundamentals in Java or JavaScript/React, two solid GitHub projects, and free verified applications on shivanitech.in are sufficient.")
                    )
            ),
            new CareerGuideMeta(
                    "java-spring-boot-interview-questions-chennai",
                    "Interview Prep",
                    "Top Java & Spring Boot Interview Questions for Chennai Developers",
                    "Master high-frequency Core Java 17+, Spring Boot, REST microservices, MongoDB/SQL, and JWT authentication questions asked by Chennai tech interviewers.",
                    "Java interview questions Chennai, Spring Boot interview prep, backend Java developer Chennai, Shivani Technologies",
                    "Java & Spring Boot Interview Prep for Chennai Backend Roles",
                    "Focused interview checklist covering Java collections, streams, Spring IoC/AOP, database indexing, transactional boundaries, and API security.",
                    "7 min read",
                    "2026-12-29",
                    List.of(
                            "Core Java: HashMap internals, ConcurrentHashMap, Streams/Optionals, immutability, Java 17 records & sealed classes.",
                            "Spring Boot & REST: dependency injection, @ControllerAdvice exception handling, Spring Security JWT stateless filter chains.",
                            "Database & Performance: SQL joins/N+1 query fixes, MongoDB indexes, caching headers, and connection pool tuning."
                    ),
                    List.of(
                            new FaqItem("How much Java depth do Chennai companies expect at 0-3 years?",
                                    "Interviewers expect clean Core Java OOP/Collections mastery, building end-to-end CRUD + auth REST APIs in Spring Boot, and debugging SQL or MongoDB queries."),
                            new FaqItem("Where can I test my Java skills before applying?",
                                    "Take the timed Java assessment on /test to benchmark fundamentals under interview-style time limits.")
                    )
            ),
            new CareerGuideMeta(
                    "react-frontend-interview-prep-chennai",
                    "Interview Prep",
                    "React JS & Frontend Interview Prep Guide (Hooks, State & Performance)",
                    "Prepare for React JS developer interviews in Chennai covering hooks lifecycle, state architecture, Core Web Vitals, accessibility, and API handling.",
                    "React JS interview questions Chennai, frontend developer interview prep, React developer Chennai, Shivani Technologies",
                    "React JS Developer Interview Prep: Hooks, Architecture & Web Speed",
                    "Hands-on guide for frontend candidates targeting Chennai SaaS startups and product engineering teams.",
                    "6 min read",
                    "2026-12-30",
                    List.of(
                            "React Hooks & Rendering: useEffect cleanup, stale closures, useCallback/useMemo trade-offs, controlled vs uncontrolled forms.",
                            "Routing & Performance: React.lazy code splitting, route prefetching, image WebP/CLS optimization, avoiding cascading re-renders.",
                            "Real-World Debugging: JWT refresh/auth state sync, optimistic updates, error boundaries, and responsive mobile accessibility."
                    ),
                    List.of(
                            new FaqItem("Do Chennai startups ask DSA or practical React machine coding?",
                                    "Most React interviews in Chennai pair JavaScript/array problems with a live component build (search/filter list, debounced input, or form validation)."),
                            new FaqItem("Should React developers learn SEO & Core Web Vitals?",
                                    "Yes. Understanding SSR/prerendering, canonical tags, code splitting, and LCP/CLS makes frontend candidates significantly stronger.")
                    )
            ),
            new CareerGuideMeta(
                    "chennai-it-hubs-salary-commute-guide",
                    "Chennai Hiring Hubs",
                    "Chennai IT Hubs Guide: OMR, Guindy, Velachery, T. Nagar, Tambaram & Villivakkam",
                    "Compare Chennai tech corridors, major IT parks, metro/MRTS/rail connectivity, typical pay bands, and active roles across Chennai hiring zones.",
                    "Chennai IT hubs guide, OMR vs Guindy vs Tambaram IT jobs, Ambattur IT park, Villivakkam jobs, Shivani Technologies",
                    "Chennai IT Corridors Guide: Parks, Transit & Hiring Hubs Compared",
                    "Local career navigation breakdown helping Chennai candidates match skill tracks with commute corridors and tech parks.",
                    "5 min read",
                    "2026-12-31",
                    List.of(
                            "OMR & Sholinganallur: Product SaaS, global delivery centers (Tidel Park to Siruseri SIPCOT); highest concentration of full-stack & cloud roles.",
                            "Guindy & Velachery: Rapid Metro + MRTS access, Olympia Tech Park, strong mix of fintech, QA, and analytics openings.",
                            "Tambaram (MEPZ / GST Road) & Ambattur-Villivakkam: Accessible fresher hubs via suburban rail with strong Java, support, and engineering teams."
                    ),
                    List.of(
                            new FaqItem("Which Chennai hub has the best public transport access?",
                                    "Guindy offers both Metro and Suburban Rail interchange, while Tambaram, T. Nagar (Mambalam), Ambattur, and Villivakkam sit directly on Chennai suburban lines."),
                            new FaqItem("Where can I browse Chennai jobs filtered by locality?",
                                    "Use our dedicated corridor pages for OMR, T. Nagar, Velachery, Guindy, Tambaram, and Ambattur-Villivakkam directly on Shivani Technologies.")
                    )
            )
    );

    private static final Map<String, CareerGuideMeta> GUIDE_BY_SLUG = CAREER_GUIDES.stream()
            .collect(Collectors.toMap(CareerGuideMeta::slug, g -> g, (a, b) -> a, LinkedHashMap::new));

    private static final Map<String, LandingSeoConfig> LANDING_BY_SLUG = CHENNAI_LANDING_PAGES.stream()
            .collect(Collectors.toMap(LandingSeoConfig::slug, cfg -> cfg, (a, b) -> a, LinkedHashMap::new));

    private static final Set<String> NOINDEX_ROUTES = Set.of(
            "/seeker-dashboard",
            "/employer-dashboard",
            "/admin-dashboard",
            "/mobile-auth",
            "/reset-password"
    );

    public RenderedPage renderRoute(String requestPath) {
        return renderRoute(requestPath, loadTemplateHtml());
    }

    public RenderedPage renderRoute(String requestPath, String templateHtml) {
        String path = normalizeRoutePath(requestPath);
        List<Job> activeJobs = safeActiveJobs();

        if (NOINDEX_ROUTES.contains(path)) {
            return renderBasicPage(
                    HttpStatus.OK,
                    templateHtml,
                    routeDashboardTitle(path),
                    "Manage your Shivani Technologies account, applications, and dashboard tools.",
                    "Shivani Technologies dashboard",
                    path,
                    true,
                    "<h1>" + escapeHtml(routeDashboardTitle(path)) + "</h1>",
                    List.of()
            );
        }

        if ("/".equals(path)) {
            return renderHomePage(templateHtml, activeJobs);
        }

        if ("/jobs".equals(path)) {
            return renderJobsDirectoryPage(templateHtml, activeJobs);
        }

        String bareSlug = path.startsWith("/") ? path.substring(1) : path;
        if (LANDING_BY_SLUG.containsKey(bareSlug)) {
            return renderChennaiLandingPage(templateHtml, LANDING_BY_SLUG.get(bareSlug), activeJobs);
        }

        if ("/career-guides".equals(path)) {
            return renderCareerGuidesHubPage(templateHtml);
        }

        if (path.startsWith("/career-guides/")) {
            String guideSlug = path.substring("/career-guides/".length());
            return renderCareerGuideDetailPage(templateHtml, guideSlug);
        }

        if (path.startsWith("/jobs/category/")) {
            String catSlug = path.substring("/jobs/category/".length());
            return renderCategoryPage(templateHtml, path, catSlug, activeJobs);
        }

        if (path.startsWith("/jobs/")) {
            String segment = path.substring("/jobs/".length());
            return renderJobDetailPage(templateHtml, segment);
        }

        return switch (path) {
            case "/companies" -> renderBasicPage(
                    HttpStatus.OK,
                    templateHtml,
                    "Top Hiring IT Companies in Chennai & India | Shivani Technologies",
                    "Discover verified IT employers and technology companies hiring software developers, freshers, and engineers on Shivani Technologies.",
                    "IT companies in Chennai, top employers India, verified hiring companies, Shivani Technologies",
                    "/companies",
                    false,
                    buildStandardShell("Top Hiring Companies on Shivani Technologies",
                            "Explore verified technology employers and startups actively recruiting talent across Chennai and India.",
                            activeJobs),
                    List.of(buildBreadcrumbSchema(List.of(
                            Map.entry("Home", "/"),
                            Map.entry("Companies", "/companies")
                    )))
            );
            case "/services" -> renderBasicPage(
                    HttpStatus.OK,
                    templateHtml,
                    "IT Services \u2013 Web, App & SEO Engineering | Shivani Technologies",
                    "Explore website development, Android/iOS mobile app engineering, full-stack Java/React development, and technical SEO services by Shivani Technologies Chennai.",
                    "IT services Chennai, web development company Chennai, app development, SEO optimization, Shivani Technologies",
                    "/services",
                    false,
                    buildStandardShell("IT & Software Engineering Services",
                            "End-to-end website development, Android/iOS app engineering, full-stack Java/React delivery, and search architecture in Chennai.",
                            activeJobs),
                    List.of(
                            buildBreadcrumbSchema(List.of(
                                    Map.entry("Home", "/"),
                                    Map.entry("Services", "/services")
                            )),
                            buildOrganizationSchema()
                    )
            );
            case "/financial" -> renderBasicPage(
                    HttpStatus.OK,
                    templateHtml,
                    "Financial Tools & Salary Planning | Shivani Technologies",
                    "Plan CTC breakdown, take-home salary estimates, and career compensation milestones using financial planning tools on Shivani Technologies.",
                    "salary calculator India, CTC planning, financial tools, Shivani Technologies",
                    "/financial",
                    false,
                    buildStandardShell("Financial Tools & Compensation Planning",
                            "Evaluate take-home salary, CTC structures, and savings milestones cleanly before accepting your next tech offer.",
                            activeJobs),
                    List.of(buildBreadcrumbSchema(List.of(
                            Map.entry("Home", "/"),
                            Map.entry("Financial Tools", "/financial")
                    )))
            );
            case "/contact" -> renderBasicPage(
                    HttpStatus.OK,
                    templateHtml,
                    "Contact Shivani Technologies \u2013 Villivakkam, Chennai",
                    "Reach Shivani Technologies in Villivakkam, Chennai for IT hiring, career support, web/app engineering, and employer onboarding.",
                    "Contact Shivani Technologies, Villivakkam Chennai IT office, hiring support Chennai",
                    "/contact",
                    false,
                    buildStandardShell("Contact Shivani Technologies Chennai",
                            "Visit us at Old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam, Chennai - 600049 or call +91 97907 04999.",
                            activeJobs),
                    List.of(
                            buildBreadcrumbSchema(List.of(
                                    Map.entry("Home", "/"),
                                    Map.entry("Contact Us", "/contact")
                            )),
                            buildLocalBusinessSchema()
                    )
            );
            case "/test" -> renderBasicPage(
                    HttpStatus.OK,
                    templateHtml,
                    "Skill Assessments \u2013 Java, React & Coding Tests | Shivani Technologies",
                    "Take timed technical skill assessments in Frontend, Backend, Java, Python, React, and MERN to stand out to Chennai employers.",
                    "coding skill assessment, Java skill test, React assessment, IT technical quiz, Shivani Technologies",
                    "/test",
                    false,
                    buildStandardShell("Technical Skill Assessments",
                            "Validate your Frontend, Backend, Java, Python, React, and MERN stack skills with timed 20-question assessments.",
                            activeJobs),
                    List.of(buildBreadcrumbSchema(List.of(
                            Map.entry("Home", "/"),
                            Map.entry("Skill Assessments", "/test")
                    )))
            );
            default -> renderBasicPage(
                    HttpStatus.NOT_FOUND,
                    templateHtml,
                    "Page Not Found | Shivani Technologies",
                    "The page you requested could not be found on Shivani Technologies.",
                    "Shivani Technologies",
                    path,
                    true,
                    buildStandardShell("Page Not Found",
                            "Explore active jobs in Chennai and India or visit our homepage.",
                            activeJobs),
                    List.of()
            );
        };
    }

    private RenderedPage renderHomePage(String templateHtml, List<Job> activeJobs) {
        String title = "IT Jobs in Chennai & Fresher Tech Hiring | Shivani Technologies";
        String desc = "Find verified IT jobs in Chennai, Java, React, Python, Full Stack, QA testing, and fresher developer vacancies. Take skill assessments and apply directly on Shivani Technologies.";
        String keywords = "IT Jobs in Chennai, Jobs in Chennai, Freshers Jobs in Chennai, Software Developer Jobs in Chennai, Java Developer Jobs Chennai, React Developer Jobs Chennai, Shivani Technologies";

        List<FaqItem> homeFaqs = List.of(
                new FaqItem("How do I apply for IT jobs in Chennai on Shivani Technologies?",
                        "Create a free job seeker profile, upload your updated resume, take a 20-question technical skill assessment on /test, and apply directly to verified openings on shivanitech.in and the Android app."),
                new FaqItem("What tech roles are listed across Chennai hiring corridors?",
                        "We list verified Software Developer, Java Spring Boot, React JS, Full Stack, Python, Software Testing QA, Data Science, Internship, Remote, and Fresher IT jobs across OMR, Guindy, Velachery, Tambaram, and Ambattur/Villivakkam."),
                new FaqItem("How do Skill Assessments and Application Tracking work?",
                        "Candidates take timed 20-question technical assessments to highlight verified skills, and track live recruiter milestones including Resume Viewed, Contact Viewed, and Shortlisted status.")
        );

        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:960px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<h1>Find IT Jobs in Chennai &amp; Launch Your Tech Career</h1>");
        body.append("<p>Discover verified IT, fresher, Java, React, Python, Full Stack, and QA testing openings in Chennai and across India. Take timed skill assessments and apply directly.</p>");
        appendChennaiLinksSection(body);
        appendJobLinksList(body, "Latest Verified Openings", activeJobs.stream().limit(8).toList());
        appendFaqsSection(body, homeFaqs);
        body.append("</main>");

        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                title,
                desc,
                keywords,
                "/",
                false,
                body.toString(),
                List.of(
                        buildOrganizationSchema(),
                        buildWebsiteSchema(),
                        buildSoftwareAppSchema(),
                        buildFaqSchema(homeFaqs)
                )
        );
    }

    private RenderedPage renderJobsDirectoryPage(String templateHtml, List<Job> activeJobs) {
        String title = "Browse Verified IT & Tech Jobs in Chennai & India | Shivani Technologies";
        String desc = "Search verified full-time IT openings, Java, React, Python, Full Stack, remote work, and fresher roles across Chennai and India on Shivani Technologies.";
        String keywords = "IT Jobs in Chennai, Jobs in Chennai, software developer vacancies, fresher hiring India, Shivani Technologies";

        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:960px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<h1>Explore All Verified Job Openings</h1>");
        body.append("<p>Filter verified vacancies by skill, salary, and Chennai or pan-India location.</p>");
        appendChennaiLinksSection(body);
        appendJobLinksList(body, "Active Job Listings (" + activeJobs.size() + ")", activeJobs.stream().limit(25).toList());
        body.append("</main>");

        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                title,
                desc,
                keywords,
                "/jobs",
                false,
                body.toString(),
                List.of(
                        buildBreadcrumbSchema(List.of(
                                Map.entry("Home", "/"),
                                Map.entry("Jobs", "/jobs")
                        )),
                        buildItemListSchema(activeJobs, "Verified Job Openings on Shivani Technologies", "/jobs")
                )
        );
    }

    private RenderedPage renderChennaiLandingPage(String templateHtml, LandingSeoConfig cfg, List<Job> activeJobs) {
        List<Job> matching = activeJobs.stream()
                .filter(job -> matchesLandingSlug(job, cfg.slug()))
                .toList();

        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:960px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<nav aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> / <a href=\"/jobs\">Jobs</a> / <span>")
                .append(escapeHtml(cfg.h1())).append("</span></nav>");
        body.append("<h1>").append(escapeHtml(cfg.h1())).append("</h1>");
        body.append("<p>").append(escapeHtml(cfg.intro())).append("</p>");

        appendJobLinksList(body, "Latest Matching Openings", matching.isEmpty() ? activeJobs.stream().limit(6).toList() : matching);

        body.append("<section><h2>Salary, Experience &amp; Chennai Hiring Hubs</h2>");
        body.append("<p>").append(escapeHtml(cfg.salarySummary())).append("</p>");
        body.append("<p>").append(escapeHtml(cfg.hubsSummary())).append("</p>");
        appendSalaryTable(body, cfg.slug());
        body.append("</section>");

        body.append("<section><h2>Core Skills Employers Hire For</h2><p>")
                .append(escapeHtml(String.join(" • ", getSkillsForSlug(cfg.slug()))))
                .append("</p></section>");

        body.append("<section><h2>Simple Application Process</h2>");
        body.append("<ol><li>Create a free job seeker profile and upload your PDF resume.</li>");
        body.append("<li>Complete a 20-question technical skill assessment on /test to stand out.</li>");
        body.append("<li>Apply in one click and track Resume Viewed and Shortlisted status live.</li></ol></section>");

        appendFaqsSection(body, cfg.faqs());
        appendChennaiLinksSection(body);
        body.append("</main>");

        String path = "/" + cfg.slug();
        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                cfg.title(),
                cfg.description(),
                cfg.keywords(),
                path,
                false,
                body.toString(),
                List.of(
                        buildBreadcrumbSchema(List.of(
                                Map.entry("Home", "/"),
                                Map.entry("Jobs", "/jobs"),
                                Map.entry(cfg.h1(), path)
                        )),
                        buildItemListSchema(matching, cfg.h1(), path),
                        buildFaqSchema(cfg.faqs())
                )
        );
    }

    private RenderedPage renderCategoryPage(String templateHtml, String path, String catSlug, List<Job> activeJobs) {
        String label = Arrays.stream(catSlug.split("-"))
                .filter(s -> !s.isBlank())
                .map(s -> Character.toUpperCase(s.charAt(0)) + s.substring(1))
                .collect(Collectors.joining(" "));
        if (label.isBlank()) {
            label = "IT & Software";
        }
        String heading = label + " Jobs in Chennai & India";
        String title = label + " Jobs in Chennai & India | Shivani Technologies";
        String desc = "Discover verified " + label + " job openings, salary benchmarks, and career opportunities in Chennai and India on Shivani Technologies.";

        List<Job> matching = activeJobs.stream()
                .filter(job -> matchesCategorySlug(job, catSlug))
                .toList();

        List<FaqItem> catFaqs = List.of(
                new FaqItem("Are " + label + " jobs available in Chennai for freshers and experienced candidates?",
                        "Yes. Verified employers post both entry-level trainee and experienced " + label + " openings in Chennai and remote India tracks on Shivani Technologies."),
                new FaqItem("How do I apply faster to " + label + " roles?",
                        "Upload an updated PDF resume, take a matching domain skill test under /test, and apply directly with live shortlist tracking.")
        );

        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:960px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<nav aria-label=\"Breadcrumb\"><a href=\"/\">Home</a> / <a href=\"/jobs\">Jobs</a> / <span>")
                .append(escapeHtml(heading)).append("</span></nav>");
        body.append("<h1>").append(escapeHtml(heading)).append("</h1>");
        body.append("<p>").append(escapeHtml(desc)).append("</p>");
        appendJobLinksList(body, "Open Roles", matching.isEmpty() ? activeJobs.stream().limit(6).toList() : matching);
        appendFaqsSection(body, catFaqs);
        appendChennaiLinksSection(body);
        body.append("</main>");

        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                title,
                desc,
                label + " jobs Chennai, " + label + " jobs India, Shivani Technologies",
                path,
                false,
                body.toString(),
                List.of(
                        buildBreadcrumbSchema(List.of(
                                Map.entry("Home", "/"),
                                Map.entry("Jobs", "/jobs"),
                                Map.entry(heading, path)
                        )),
                        buildItemListSchema(matching, heading, path),
                        buildFaqSchema(catFaqs)
                )
        );
    }

    private RenderedPage renderJobDetailPage(String templateHtml, String segment) {
        Long jobId = parseLeadingId(segment);
        Job job = (jobId != null && jobRepository != null) ? jobRepository.findById(jobId).orElse(null) : null;

        if (job == null) {
            return renderBasicPage(
                    HttpStatus.NOT_FOUND,
                    templateHtml,
                    "Job Listing Not Found | Shivani Technologies",
                    "The requested job posting does not exist or has been removed.",
                    "Shivani Technologies jobs",
                    "/jobs/" + segment,
                    true,
                    "<main style=\"max-width:860px;margin:0 auto;padding:24px;\"><h1>Job Listing Not Found</h1><p>This opening could not be found.</p><p><a href=\"/jobs-in-chennai\">Browse Jobs in Chennai</a></p></main>",
                    List.of()
            );
        }

        if (!job.publishedActive()) {
            return renderBasicPage(
                    HttpStatus.GONE,
                    templateHtml,
                    "Job Listing Expired | Shivani Technologies",
                    "This job opening has closed or expired. Explore the latest active openings on Shivani Technologies.",
                    "Shivani Technologies jobs",
                    getJobPath(job),
                    true,
                    "<main style=\"max-width:860px;margin:0 auto;padding:24px;\"><h1>Job Listing Expired or Closed</h1><p>This vacancy is no longer accepting applications.</p><p><a href=\"/jobs-in-chennai\">Explore Latest Jobs in Chennai</a></p></main>",
                    List.of()
            );
        }

        String canonicalPath = getJobPath(job);
        String company = nonBlank(job.getCompany(), "Verified Hiring Partner");
        String location = nonBlank(job.getLocation(), "Chennai");
        String jobType = nonBlank(job.getType(), "Full-time");
        String salaryText = job.getSalary() != null && !job.getSalary().isBlank() ? job.getSalary().trim() : null;

        String title = job.getTitle() + " at " + company + " - " + location + " | Shivani Technologies";
        String desc = "Apply for " + job.getTitle() + " at " + company + " in " + location + "."
                + (salaryText != null ? " Salary: " + salaryText + "." : "")
                + " Employment Type: " + jobType + ". Apply on Shivani Technologies.";
        String tagsCsv = (job.getTags() != null && !job.getTags().isEmpty())
                ? String.join(", ", job.getTags())
                : "IT jobs Chennai, software developer";
        String keywords = job.getTitle() + ", " + company + ", jobs in " + location + ", " + tagsCsv;

        String datePosted = (job.getPostedAt() != null ? job.getPostedAt() : LocalDateTime.now())
                .toLocalDate().format(DateTimeFormatter.ISO_LOCAL_DATE);
        LocalDateTime expiryDt = job.getExpiresAt() != null
                ? job.getExpiresAt()
                : (job.getPostedAt() != null ? job.getPostedAt() : LocalDateTime.now()).plusDays(45);
        String validThrough = expiryDt.toLocalDate().format(DateTimeFormatter.ISO_LOCAL_DATE) + "T23:59:59+05:30";

        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:860px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<nav><a href=\"/\">Home</a> / <a href=\"/jobs\">Jobs</a> / <span>")
                .append(escapeHtml(job.getTitle())).append("</span></nav>");
        body.append("<h1>").append(escapeHtml(job.getTitle())).append("</h1>");
        body.append("<p><strong>Company:</strong> ").append(escapeHtml(company))
                .append(" &bull; <strong>Location:</strong> ").append(escapeHtml(location))
                .append(" &bull; <strong>Type:</strong> ").append(escapeHtml(jobType)).append("</p>");
        if (salaryText != null) {
            body.append("<p><strong>Salary:</strong> ").append(escapeHtml(salaryText)).append("</p>");
        }
        body.append("<p><strong>Posted:</strong> ").append(escapeHtml(datePosted))
                .append(" &bull; <strong>Apply Before:</strong> ").append(escapeHtml(expiryDt.toLocalDate().toString())).append("</p>");
        body.append("<section><h2>Job Description</h2><p>")
                .append(escapeHtml(buildPlainDescription(job, company, location, tagsCsv))).append("</p></section>");
        if (job.getTags() != null && !job.getTags().isEmpty()) {
            body.append("<section><h3>Required Skills</h3><p>").append(escapeHtml(tagsCsv)).append("</p></section>");
        }
        body.append("<p><a href=\"/it-jobs-in-chennai\">IT Jobs in Chennai</a> &bull; <a href=\"/jobs-in-chennai\">All Jobs in Chennai</a> &bull; <a href=\"/fresher-jobs-in-chennai\">Freshers Jobs in Chennai</a></p>");
        appendChennaiLinksSection(body);
        body.append("</main>");

        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                title,
                desc,
                keywords,
                canonicalPath,
                false,
                body.toString(),
                List.of(
                        buildJobPostingSchema(job, company, location, salaryText, datePosted, validThrough, tagsCsv),
                        buildBreadcrumbSchema(List.of(
                                Map.entry("Home", "/"),
                                Map.entry("Jobs", "/jobs"),
                                Map.entry(job.getTitle(), canonicalPath)
                        ))
                )
        );
    }

    private RenderedPage renderBasicPage(
            HttpStatus status,
            String templateHtml,
            String title,
            String description,
            String keywords,
            String path,
            boolean noindex,
            String bodyHtml,
            List<Map<String, Object>> schemas
    ) {
        String canonicalUrl = SITE_URL + (path.startsWith("/") ? path : "/" + path);
        String robots = noindex
                ? "noindex, nofollow"
                : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";

        StringBuilder head = new StringBuilder();
        head.append("\n    <title>").append(escapeHtml(title)).append("</title>\n");
        head.append("    <meta data-ssr-seo=\"true\" name=\"title\" content=\"").append(escapeHtml(title)).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" name=\"description\" content=\"").append(escapeHtml(description)).append("\" />\n");
        if (keywords != null && !keywords.isBlank()) {
            head.append("    <meta data-ssr-seo=\"true\" name=\"keywords\" content=\"").append(escapeHtml(keywords)).append("\" />\n");
        }
        head.append("    <meta data-ssr-seo=\"true\" name=\"author\" content=\"Shivani Technologies\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" name=\"robots\" content=\"").append(robots).append("\" />\n");
        head.append("    <link data-ssr-seo=\"true\" rel=\"canonical\" href=\"").append(escapeHtml(canonicalUrl)).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" property=\"og:locale\" content=\"en_IN\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" property=\"og:site_name\" content=\"Shivani Technologies\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" property=\"og:title\" content=\"").append(escapeHtml(title)).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" property=\"og:description\" content=\"").append(escapeHtml(description)).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" property=\"og:url\" content=\"").append(escapeHtml(canonicalUrl)).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" property=\"og:type\" content=\"website\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" property=\"og:image\" content=\"").append(ORG_LOGO).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" name=\"twitter:card\" content=\"summary_large_image\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" name=\"twitter:title\" content=\"").append(escapeHtml(title)).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" name=\"twitter:description\" content=\"").append(escapeHtml(description)).append("\" />\n");
        head.append("    <meta data-ssr-seo=\"true\" name=\"twitter:image\" content=\"").append(ORG_LOGO).append("\" />\n");

        if (schemas != null && !schemas.isEmpty()) {
            for (Map<String, Object> schema : schemas) {
                if (schema == null || schema.isEmpty()) continue;
                head.append("    <script data-ssr-seo=\"true\" type=\"application/ld+json\">")
                        .append(toJson(schema))
                        .append("</script>\n");
            }
        }

        String html = replaceSsrBlock(templateHtml, head.toString());
        if (html.contains(ROOT_DIV)) {
            html = html.replace(ROOT_DIV, "<div id=\"root\">" + bodyHtml + "</div>");
        }
        return new RenderedPage(status, html);
    }

    private String replaceSsrBlock(String templateHtml, String newHeadContent) {
        int startIdx = templateHtml.indexOf(SSR_HEAD_START);
        int endIdx = templateHtml.indexOf(SSR_HEAD_END);
        if (startIdx >= 0 && endIdx > startIdx) {
            return templateHtml.substring(0, startIdx)
                    + SSR_HEAD_START
                    + newHeadContent
                    + "    "
                    + templateHtml.substring(endIdx);
        }
        // Test fallback if built template doesn't have markers
        int closeHead = templateHtml.indexOf("</head>");
        if (closeHead >= 0) {
            return templateHtml.substring(0, closeHead) + newHeadContent + templateHtml.substring(closeHead);
        }
        return templateHtml;
    }

    private String loadTemplateHtml() {
        String cached = this.cachedTemplate;
        if (cached != null) {
            return cached;
        }
        synchronized (this) {
            if (this.cachedTemplate != null) {
                return this.cachedTemplate;
            }
            ClassPathResource resource = new ClassPathResource("static/index.html");
            if (resource.exists()) {
                try {
                    this.cachedTemplate = resource.getContentAsString(StandardCharsets.UTF_8);
                    return this.cachedTemplate;
                } catch (IOException ignored) {
                }
            }
            return FALLBACK_HTML;
        }
    }

    private List<Job> safeActiveJobs() {
        if (jobRepository == null) {
            return Collections.emptyList();
        }
        try {
            List<Job> list = jobRepository.findActiveJobs();
            return list != null ? list : Collections.emptyList();
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private static boolean matchesLandingSlug(Job job, String slug) {
        if (job == null) return false;
        String loc = safeLower(job.getLocation());
        String title = safeLower(job.getTitle());
        String desc = safeLower(job.getDescription());
        String type = safeLower(job.getType());
        String tags = job.getTags() != null
                ? job.getTags().stream().filter(Objects::nonNull).map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.joining(" "))
                : "";
        String combined = title + " " + tags + " " + desc;
        String geoCombined = loc + " " + combined;

        return switch (slug) {
            case "jobs-in-chennai" -> loc.contains("chennai") || loc.contains("tamil nadu");
            case "it-jobs-in-chennai" -> (loc.contains("chennai") || loc.isBlank()) && (
                    combined.contains("developer") || combined.contains("software") || combined.contains("engineer")
                            || combined.contains("java") || combined.contains("react") || combined.contains("data")
                            || combined.contains("qa") || combined.contains("cloud") || combined.contains("it")
                            || combined.contains("web") || combined.contains("full stack")
            );
            case "fresher-jobs-in-chennai" -> combined.contains("fresher") || combined.contains("entry")
                    || combined.contains("trainee") || combined.contains("graduate")
                    || combined.contains("junior") || combined.contains("intern") || type.contains("intern");
            case "software-developer-jobs-in-chennai" -> combined.contains("software") || combined.contains("developer")
                    || combined.contains("full stack") || combined.contains("sde") || combined.contains("backend")
                    || combined.contains("frontend") || combined.contains("react") || combined.contains("java");
            case "react-developer-jobs-in-chennai" -> combined.contains("react") || combined.contains("frontend")
                    || combined.contains("front-end") || combined.contains("typescript") || combined.contains("javascript");
            case "java-developer-jobs-in-chennai" -> combined.contains("java") || combined.contains("spring")
                    || combined.contains("j2ee") || combined.contains("microservices");
            case "full-stack-developer-jobs-in-chennai" -> combined.contains("full stack")
                    || combined.contains("fullstack") || combined.contains("mern")
                    || (combined.contains("react") && (combined.contains("node") || combined.contains("java")));
            case "python-developer-jobs-in-chennai" -> combined.contains("python") || combined.contains("django")
                    || combined.contains("fastapi") || combined.contains("flask") || combined.contains("machine learning");
            case "software-testing-jobs-in-chennai" -> combined.contains("testing") || combined.contains("qa")
                    || combined.contains("selenium") || combined.contains("playwright") || combined.contains("sdet")
                    || combined.contains("automation test") || combined.contains("quality");
            case "work-from-home-jobs-in-chennai" -> loc.contains("remote") || combined.contains("work from home")
                    || combined.contains("wfh") || combined.contains("hybrid");
            case "jobs-in-omr-chennai" -> geoCombined.contains("omr") || geoCombined.contains("sholinganallur")
                    || geoCombined.contains("taramani") || geoCombined.contains("tidel") || geoCombined.contains("siruseri")
                    || geoCombined.contains("perungudi");
            case "jobs-in-t-nagar-chennai" -> geoCombined.contains("t. nagar") || geoCombined.contains("t nagar")
                    || geoCombined.contains("nungambakkam") || geoCombined.contains("kodambakkam") || geoCombined.contains("anna salai");
            case "jobs-in-velachery-chennai" -> geoCombined.contains("velachery") || geoCombined.contains("taramani link");
            case "jobs-in-guindy-chennai" -> geoCombined.contains("guindy") || geoCombined.contains("ekkatuthangal")
                    || geoCombined.contains("olympia");
            case "jobs-in-tambaram-chennai" -> geoCombined.contains("tambaram") || geoCombined.contains("mepz")
                    || geoCombined.contains("chromepet") || geoCombined.contains("pallavaram") || geoCombined.contains("perungalathur");
            case "jobs-in-ambattur-villivakkam-chennai" -> geoCombined.contains("ambattur")
                    || geoCombined.contains("villivakkam") || geoCombined.contains("padi");
            default -> false;
        };
    }

    private RenderedPage renderCareerGuidesHubPage(String templateHtml) {
        String title = "Chennai Career Guides & IT Interview Prep | Shivani Technologies";
        String desc = "Actionable fresher guides, Java & React interview preparation checklists, and Chennai IT corridor hiring insights on Shivani Technologies.";
        String keywords = "Chennai fresher IT guide, Java interview prep, React interview questions, OMR Guindy salary guide, Shivani Technologies";

        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:960px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<nav><a href=\"/\">Home</a> / <span>Career Guides</span></nav>");
        body.append("<h1>Chennai Career Guides &amp; Interview Preparation</h1>");
        body.append("<p>").append(escapeHtml(desc)).append("</p><ul>");

        Map<String, CareerGuideMeta> combined = new LinkedHashMap<>();
        if (hiringReportService != null) {
            for (SeoResearchArticle pub : hiringReportService.getPublishedArticles()) {
                if (pub.getSlug() != null) {
                    String datePub = pub.getPublishedAt() != null
                            ? pub.getPublishedAt().toLocalDate().toString()
                            : LocalDate.now().toString();
                    combined.put(pub.getSlug(), new CareerGuideMeta(
                            pub.getSlug(),
                            nonBlank(pub.getCategory(), "Career Guide"),
                            nonBlank(pub.getTitle(), pub.getH1()),
                            nonBlank(pub.getDescription(), pub.getSummary()),
                            nonBlank(pub.getKeywords(), "Chennai IT jobs, Shivani Technologies"),
                            nonBlank(pub.getH1(), pub.getSlug()),
                            nonBlank(pub.getSummary(), ""),
                            nonBlank(pub.getReadTime(), "6 min read"),
                            datePub,
                            Collections.emptyList(),
                            Collections.emptyList()
                    ));
                }
            }
        }
        for (CareerGuideMeta g : CAREER_GUIDES) {
            combined.putIfAbsent(g.slug(), g);
        }

        List<Map<String, Object>> guideListItems = new ArrayList<>();
        int idx = 1;
        for (CareerGuideMeta g : combined.values()) {
            String href = "/career-guides/" + g.slug();
            body.append("<li><a href=\"").append(href).append("\"><strong>")
                    .append(escapeHtml(g.h1())).append("</strong></a> &ndash; ")
                    .append(escapeHtml(g.summary())).append("</li>");

            Map<String, Object> item = new LinkedHashMap<>();
            item.put("@type", "ListItem");
            item.put("position", idx++);
            item.put("name", g.h1());
            item.put("url", SITE_URL + href);
            guideListItems.add(item);
        }
        body.append("</ul>");
        appendChennaiLinksSection(body);
        body.append("</main>");

        Map<String, Object> listSchema = new LinkedHashMap<>();
        listSchema.put("@context", "https://schema.org");
        listSchema.put("@type", "ItemList");
        listSchema.put("name", "Shivani Technologies Career Guides");
        listSchema.put("url", SITE_URL + "/career-guides");
        listSchema.put("numberOfItems", guideListItems.size());
        listSchema.put("itemListElement", guideListItems);

        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                title,
                desc,
                keywords,
                "/career-guides",
                false,
                body.toString(),
                List.of(
                        buildBreadcrumbSchema(List.of(
                                Map.entry("Home", "/"),
                                Map.entry("Career Guides", "/career-guides")
                        )),
                        listSchema
                )
        );
    }

    private RenderedPage renderCareerGuideDetailPage(String templateHtml, String guideSlug) {
        SeoResearchArticle dbPublished = hiringReportService != null
                ? hiringReportService.getPublishedArticleBySlug(guideSlug).orElse(null)
                : null;
        if (dbPublished != null) {
            return renderDynamicPublishedArticle(templateHtml, dbPublished);
        }
        CareerGuideMeta guide = GUIDE_BY_SLUG.get(guideSlug);
        if (guide == null) {
            return renderBasicPage(
                    HttpStatus.NOT_FOUND,
                    templateHtml,
                    "Career Guide Not Found | Shivani Technologies",
                    "The requested career article could not be found.",
                    "career guides Chennai",
                    "/career-guides/" + guideSlug,
                    true,
                    "<main style=\"max-width:860px;margin:0 auto;padding:24px;\"><h1>Guide Not Found</h1><p><a href=\"/career-guides\">Browse all Career Guides</a></p></main>",
                    List.of()
            );
        }

        String path = "/career-guides/" + guide.slug();
        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:860px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<nav><a href=\"/\">Home</a> / <a href=\"/career-guides\">Career Guides</a> / <span>")
                .append(escapeHtml(guide.h1())).append("</span></nav>");
        body.append("<h1>").append(escapeHtml(guide.h1())).append("</h1>");
        body.append("<p>").append(escapeHtml(guide.summary())).append(" (").append(escapeHtml(guide.readTime())).append(")</p>");
        body.append("<section><h2>Key Action Checklist</h2><ul>");
        for (String point : guide.keySections()) {
            body.append("<li>").append(escapeHtml(point)).append("</li>");
        }
        body.append("</ul></section>");
        appendFaqsSection(body, guide.faqs());
        appendChennaiLinksSection(body);
        body.append("</main>");

        Map<String, Object> publisher = new LinkedHashMap<>();
        publisher.put("@type", "Organization");
        publisher.put("name", "Shivani Technologies");
        publisher.put("logo", Map.of("@type", "ImageObject", "url", ORG_LOGO));

        Map<String, Object> articleSchema = new LinkedHashMap<>();
        articleSchema.put("@context", "https://schema.org");
        articleSchema.put("@type", "Article");
        articleSchema.put("headline", guide.h1());
        articleSchema.put("description", guide.description());
        articleSchema.put("datePublished", guide.datePublished());
        articleSchema.put("dateModified", guide.datePublished());
        articleSchema.put("image", ORG_LOGO);
        articleSchema.put("author", Map.of("@type", "Organization", "name", "Shivani Technologies", "url", SITE_URL));
        articleSchema.put("publisher", publisher);
        articleSchema.put("mainEntityOfPage", Map.of("@type", "WebPage", "@id", SITE_URL + path));

        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                guide.title(),
                guide.description(),
                guide.keywords(),
                path,
                false,
                body.toString(),
                List.of(
                        articleSchema,
                        buildBreadcrumbSchema(List.of(
                                Map.entry("Home", "/"),
                                Map.entry("Career Guides", "/career-guides"),
                                Map.entry(guide.h1(), path)
                        )),
                        buildFaqSchema(guide.faqs())
                )
        );
    }

    @SuppressWarnings("unchecked")
    private RenderedPage renderDynamicPublishedArticle(String templateHtml, SeoResearchArticle article) {
        String path = "/career-guides/" + article.getSlug();
        String datePub = article.getPublishedAt() != null
                ? article.getPublishedAt().toLocalDate().toString()
                : LocalDate.now().toString();
        String h1 = nonBlank(article.getH1(), article.getTitle());

        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:860px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<nav><a href=\"/\">Home</a> / <a href=\"/career-guides\">Career Guides</a> / <span>")
                .append(escapeHtml(h1)).append("</span></nav>");
        body.append("<h1>").append(escapeHtml(h1)).append("</h1>");
        body.append("<p>").append(escapeHtml(nonBlank(article.getSummary(), ""))).append("</p>");

        if (Boolean.TRUE.equals(article.getUseLivePlatformData()) && hiringReportService != null) {
            Map<String, Object> metrics = hiringReportService.computeLiveHiringMetrics();
            body.append("<section><h2>Live Chennai Platform Hiring Snapshot</h2><ul>");
            body.append("<li>Active Job Openings: ").append(metrics.get("activeJobsCount")).append("</li>");
            body.append("<li>Chennai Openings: ").append(metrics.get("chennaiJobsCount")).append("</li>");
            body.append("<li>Verified Employers: ").append(metrics.get("verifiedEmployersCount")).append("</li>");
            body.append("<li>Completed Skill Assessments: ").append(metrics.get("completedSkillTestsCount")).append("</li>");
            body.append("</ul></section>");
        }

        if (article.getSections() != null) {
            for (Map<String, Object> sec : article.getSections()) {
                body.append("<section><h2>").append(escapeHtml(String.valueOf(sec.getOrDefault("heading", "")))).append("</h2><ul>");
                Object pts = sec.get("points");
                if (pts instanceof List<?> list) {
                    for (Object p : list) {
                        body.append("<li>").append(escapeHtml(String.valueOf(p))).append("</li>");
                    }
                }
                body.append("</ul></section>");
            }
        }

        if (article.getMethodology() != null && !article.getMethodology().isBlank()) {
            body.append("<section><h2>Methodology &amp; Sources</h2><p>")
                    .append(escapeHtml(article.getMethodology())).append("</p></section>");
        }

        List<FaqItem> faqItems = new ArrayList<>();
        if (article.getFaqs() != null) {
            for (Map<String, String> f : article.getFaqs()) {
                String q = f.get("question");
                String a = f.get("answer");
                if (q != null && a != null) faqItems.add(new FaqItem(q, a));
            }
        }
        appendFaqsSection(body, faqItems);
        appendChennaiLinksSection(body);
        body.append("</main>");

        Map<String, Object> publisher = new LinkedHashMap<>();
        publisher.put("@type", "Organization");
        publisher.put("name", "Shivani Technologies");
        publisher.put("logo", Map.of("@type", "ImageObject", "url", ORG_LOGO));

        Map<String, Object> articleSchema = new LinkedHashMap<>();
        articleSchema.put("@context", "https://schema.org");
        articleSchema.put("@type", "Article");
        articleSchema.put("headline", h1);
        articleSchema.put("description", nonBlank(article.getDescription(), ""));
        articleSchema.put("datePublished", datePub);
        articleSchema.put("dateModified", datePub);
        articleSchema.put("image", ORG_LOGO);
        articleSchema.put("author", Map.of("@type", "Organization", "name", nonBlank(article.getAuthorName(), "Shivani Technologies"), "url", SITE_URL));
        articleSchema.put("publisher", publisher);
        articleSchema.put("mainEntityOfPage", Map.of("@type", "WebPage", "@id", SITE_URL + path));

        List<Map<String, Object>> schemas = new ArrayList<>();
        schemas.add(articleSchema);
        schemas.add(buildBreadcrumbSchema(List.of(
                Map.entry("Home", "/"),
                Map.entry("Career Guides", "/career-guides"),
                Map.entry(h1, path)
        )));
        if (!faqItems.isEmpty()) {
            schemas.add(buildFaqSchema(faqItems));
        }

        return renderBasicPage(
                HttpStatus.OK,
                templateHtml,
                nonBlank(article.getTitle(), h1),
                nonBlank(article.getDescription(), ""),
                nonBlank(article.getKeywords(), "Chennai IT hiring report, Shivani Technologies"),
                path,
                false,
                body.toString(),
                schemas
        );
    }

    private static void appendSalaryTable(StringBuilder body, String slug) {
        List<String[]> rows = switch (slug) {
            case "fresher-jobs-in-chennai" -> List.of(
                    new String[]{"Graduate Trainee (0-1 yr)", "2.8 - 4.5 LPA", "OMR, Tambaram MEPZ, Ambattur"},
                    new String[]{"Junior Developer / QA (1-2 yrs)", "4.2 - 6.8 LPA", "Guindy, Velachery, Sholinganallur"}
            );
            case "software-testing-jobs-in-chennai" -> List.of(
                    new String[]{"QA Fresher / Manual (0-1 yr)", "2.8 - 4.8 LPA", "Tambaram, Siruseri, Ambattur"},
                    new String[]{"Automation QA / SDET (2-5 yrs)", "6.5 - 15 LPA", "OMR, Guindy, Porur"},
                    new String[]{"Senior QA Lead (6+ yrs)", "15 - 24+ LPA", "Sholinganallur, Tidel Park"}
            );
            default -> List.of(
                    new String[]{"Fresher / Trainee (0-1 yr)", "3.0 - 5.5 LPA", "Tambaram MEPZ, Guindy, Ambattur"},
                    new String[]{"Junior Engineer (1-3 yrs)", "5.5 - 10 LPA", "Velachery, T. Nagar, OMR"},
                    new String[]{"Mid-Level Developer (3-6 yrs)", "10 - 18 LPA", "Sholinganallur, Guindy Olympia, Porur"},
                    new String[]{"Senior / Architect (6+ yrs)", "18 - 30+ LPA", "Tidel Park, Siruseri, Hybrid"}
            );
        };
        body.append("<table><thead><tr><th>Experience Level</th><th>Typical Package (Chennai)</th><th>Top Corridors</th></tr></thead><tbody>");
        for (String[] row : rows) {
            body.append("<tr><td>").append(escapeHtml(row[0]))
                    .append("</td><td>").append(escapeHtml(row[1]))
                    .append("</td><td>").append(escapeHtml(row[2])).append("</td></tr>");
        }
        body.append("</tbody></table>");
    }

    private static List<String> getSkillsForSlug(String slug) {
        return switch (slug) {
            case "react-developer-jobs-in-chennai" -> List.of("React 18/19", "TypeScript", "JavaScript ES6+", "Tailwind CSS", "Redux / Context", "REST & GraphQL", "Vite / Next.js");
            case "java-developer-jobs-in-chennai" -> List.of("Core Java 17+", "Spring Boot", "Microservices", "REST APIs", "Spring Security JWT", "SQL & MongoDB", "JUnit / Docker");
            case "full-stack-developer-jobs-in-chennai" -> List.of("React JS", "Node.js / Express", "Java Spring Boot", "TypeScript", "MongoDB & PostgreSQL", "REST APIs", "Git & AWS");
            case "python-developer-jobs-in-chennai" -> List.of("Python 3", "Django / FastAPI", "REST APIs", "PostgreSQL / MongoDB", "Pandas & SQL", "PyTest", "Docker / AWS");
            case "software-testing-jobs-in-chennai" -> List.of("Selenium WebDriver", "Playwright", "API Testing (Postman / RestAssured)", "Core Java / Python", "TestNG / JUnit", "SQL", "CI/CD Pipelines");
            case "fresher-jobs-in-chennai" -> List.of("Java / Python Basics", "React / HTML5 / CSS3", "SQL Queries", "OOP & Data Structures", "Git / GitHub", "REST API Basics");
            default -> List.of("Java & Spring Boot", "React JS & TypeScript", "Full Stack MERN", "Python / FastAPI", "QA Automation", "SQL & MongoDB", "Cloud (AWS/Azure)");
        };
    }

    private static boolean matchesCategorySlug(Job job, String catSlug) {
        if (job == null) return false;
        String title = safeLower(job.getTitle());
        String desc = safeLower(job.getDescription());
        String loc = safeLower(job.getLocation());
        String type = safeLower(job.getType());
        String tags = job.getTags() != null
                ? job.getTags().stream().filter(Objects::nonNull).map(s -> s.toLowerCase(Locale.ROOT)).collect(Collectors.joining(" "))
                : "";
        String combined = title + " " + tags + " " + desc + " " + loc;
        return switch (catSlug) {
            case "data-science" -> combined.contains("data") || combined.contains("python") || combined.contains("ml") || combined.contains("ai");
            case "internship" -> combined.contains("intern") || type.contains("intern");
            case "hr" -> combined.contains("hr") || combined.contains("recruit") || combined.contains("human resource");
            case "engineering" -> combined.contains("engineer") || combined.contains("devops") || combined.contains("cloud") || combined.contains("qa");
            case "analytics" -> combined.contains("analy") || combined.contains("power bi") || combined.contains("sql") || combined.contains("tableau");
            case "project-mgmt" -> combined.contains("project") || combined.contains("scrum") || combined.contains("product manager");
            default -> combined.contains(catSlug.replace("-", " "));
        };
    }

    private static void appendChennaiLinksSection(StringBuilder body) {
        body.append("<section><h2>Chennai Keyword Career Pages</h2><ul>");
        for (LandingSeoConfig cfg : CHENNAI_LANDING_PAGES) {
            body.append("<li><a href=\"/").append(cfg.slug()).append("\">")
                    .append(escapeHtml(cfg.h1())).append("</a></li>");
        }
        body.append("</ul></section>");
    }

    private static void appendJobLinksList(StringBuilder body, String heading, List<Job> jobs) {
        body.append("<section><h2>").append(escapeHtml(heading)).append("</h2>");
        if (jobs == null || jobs.isEmpty()) {
            body.append("<p>No active vacancies match this filter right now. Check back soon or explore all openings.</p>");
        } else {
            body.append("<ul>");
            for (Job job : jobs) {
                if (job.getId() == null) continue;
                String href = getJobPath(job);
                String comp = nonBlank(job.getCompany(), "Hiring Partner");
                String loc = nonBlank(job.getLocation(), "Chennai");
                body.append("<li><a href=\"").append(escapeHtml(href)).append("\">")
                        .append(escapeHtml(nonBlank(job.getTitle(), "Job Opportunity")))
                        .append(" at ").append(escapeHtml(comp))
                        .append(" (").append(escapeHtml(loc)).append(")</a></li>");
            }
            body.append("</ul>");
        }
        body.append("</section>");
    }

    private static void appendFaqsSection(StringBuilder body, List<FaqItem> faqs) {
        if (faqs == null || faqs.isEmpty()) return;
        body.append("<section><h2>Frequently Asked Questions</h2>");
        for (FaqItem faq : faqs) {
            body.append("<div><h3>").append(escapeHtml(faq.question())).append("</h3><p>")
                    .append(escapeHtml(faq.answer())).append("</p></div>");
        }
        body.append("</section>");
    }

    private static String buildStandardShell(String h1, String summary, List<Job> activeJobs) {
        StringBuilder body = new StringBuilder();
        body.append("<main style=\"max-width:960px;margin:0 auto;padding:24px;font-family:Inter,sans-serif;\">");
        body.append("<h1>").append(escapeHtml(h1)).append("</h1>");
        body.append("<p>").append(escapeHtml(summary)).append("</p>");
        appendChennaiLinksSection(body);
        appendJobLinksList(body, "Latest Openings", activeJobs.stream().limit(5).toList());
        body.append("</main>");
        return body.toString();
    }

    private Map<String, Object> buildOrganizationSchema() {
        Map<String, Object> org = new LinkedHashMap<>();
        org.put("@context", "https://schema.org");
        org.put("@type", "Organization");
        org.put("name", "Shivani Technologies");
        org.put("alternateName", "Shivani Tech");
        org.put("url", SITE_URL);
        org.put("logo", ORG_LOGO);
        org.put("email", "Hr@shivanitech.in");
        org.put("sameAs", List.of("https://www.linkedin.com/in/ashokthekumar"));
        org.put("address", buildPostalAddress("Chennai"));
        return org;
    }

    private Map<String, Object> buildWebsiteSchema() {
        Map<String, Object> action = new LinkedHashMap<>();
        action.put("@type", "SearchAction");
        action.put("target", SITE_URL + "/jobs?q={search_term_string}");
        action.put("query-input", "required name=search_term_string");

        Map<String, Object> site = new LinkedHashMap<>();
        site.put("@context", "https://schema.org");
        site.put("@type", "WebSite");
        site.put("name", "Shivani Technologies");
        site.put("alternateName", "shivanitech");
        site.put("url", SITE_URL + "/");
        site.put("potentialAction", action);
        return site;
    }

    private Map<String, Object> buildSoftwareAppSchema() {
        Map<String, Object> offer = new LinkedHashMap<>();
        offer.put("@type", "Offer");
        offer.put("price", "0");
        offer.put("priceCurrency", "INR");

        Map<String, Object> app = new LinkedHashMap<>();
        app.put("@context", "https://schema.org");
        app.put("@type", "SoftwareApplication");
        app.put("name", "Shivani Technologies Job Portal");
        app.put("operatingSystem", "Android");
        app.put("applicationCategory", "BusinessApplication");
        app.put("downloadUrl", SITE_URL + "/shivani-app.apk");
        app.put("offers", offer);
        return app;
    }

    private Map<String, Object> buildLocalBusinessSchema() {
        Map<String, Object> local = new LinkedHashMap<>();
        local.put("@context", "https://schema.org");
        local.put("@type", "EmploymentAgency");
        local.put("name", "Shivani Technologies");
        local.put("url", SITE_URL);
        local.put("image", ORG_LOGO);
        local.put("telephone", "+91-97907-04999");
        local.put("email", "Hr@shivanitech.in");
        local.put("address", buildPostalAddress("Chennai"));
        local.put("areaServed", List.of("Chennai", "Tamil Nadu", "India"));
        return local;
    }

    private Map<String, Object> buildBreadcrumbSchema(List<Map.Entry<String, String>> items) {
        List<Map<String, Object>> elements = new ArrayList<>();
        for (int i = 0; i < items.size(); i++) {
            Map.Entry<String, String> item = items.get(i);
            String target = item.getValue().startsWith("http") ? item.getValue() : SITE_URL + item.getValue();
            Map<String, Object> el = new LinkedHashMap<>();
            el.put("@type", "ListItem");
            el.put("position", i + 1);
            el.put("name", item.getKey());
            el.put("item", target);
            elements.add(el);
        }
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("@context", "https://schema.org");
        schema.put("@type", "BreadcrumbList");
        schema.put("itemListElement", elements);
        return schema;
    }

    private Map<String, Object> buildItemListSchema(List<Job> jobs, String name, String path) {
        List<Job> slice = jobs.stream().limit(15).toList();
        List<Map<String, Object>> elements = new ArrayList<>();
        for (int i = 0; i < slice.size(); i++) {
            Job job = slice.get(i);
            Map<String, Object> el = new LinkedHashMap<>();
            el.put("@type", "ListItem");
            el.put("position", i + 1);
            el.put("name", nonBlank(job.getTitle(), "Job Opening") + " at " + nonBlank(job.getCompany(), "Shivani Partner"));
            el.put("url", SITE_URL + getJobPath(job));
            elements.add(el);
        }
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("@context", "https://schema.org");
        schema.put("@type", "ItemList");
        schema.put("name", name);
        schema.put("url", SITE_URL + path);
        schema.put("numberOfItems", elements.size());
        schema.put("itemListElement", elements);
        return schema;
    }

    private Map<String, Object> buildFaqSchema(List<FaqItem> faqs) {
        List<Map<String, Object>> entities = new ArrayList<>();
        for (FaqItem faq : faqs) {
            Map<String, Object> ans = new LinkedHashMap<>();
            ans.put("@type", "Answer");
            ans.put("text", faq.answer());

            Map<String, Object> q = new LinkedHashMap<>();
            q.put("@type", "Question");
            q.put("name", faq.question());
            q.put("acceptedAnswer", ans);
            entities.add(q);
        }
        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("@context", "https://schema.org");
        schema.put("@type", "FAQPage");
        schema.put("mainEntity", entities);
        return schema;
    }

    private Map<String, Object> buildJobPostingSchema(
            Job job,
            String company,
            String location,
            String salaryText,
            String datePosted,
            String validThrough,
            String tagsCsv
    ) {
        String logo = ORG_LOGO;
        if (job.getEmployer() != null && job.getEmployer().getProfilePicUrl() != null && !job.getEmployer().getProfilePicUrl().isBlank()) {
            String pic = job.getEmployer().getProfilePicUrl().trim();
            logo = pic.startsWith("http") ? pic : SITE_URL + (pic.startsWith("/") ? pic : "/" + pic);
        }

        Map<String, Object> identifier = new LinkedHashMap<>();
        identifier.put("@type", "PropertyValue");
        identifier.put("name", "Shivani Technologies");
        identifier.put("value", String.valueOf(job.getId()));

        Map<String, Object> hiringOrg = new LinkedHashMap<>();
        hiringOrg.put("@type", "Organization");
        hiringOrg.put("name", company);
        hiringOrg.put("sameAs", SITE_URL);
        hiringOrg.put("logo", logo);

        Map<String, Object> addr = new LinkedHashMap<>();
        addr.put("@type", "PostalAddress");
        addr.put("addressLocality", location);
        if (location.toLowerCase(Locale.ROOT).contains("chennai")) {
            addr.put("addressRegion", "Tamil Nadu");
        }
        addr.put("addressCountry", "IN");

        Map<String, Object> place = new LinkedHashMap<>();
        place.put("@type", "Place");
        place.put("address", addr);

        Map<String, Object> schema = new LinkedHashMap<>();
        schema.put("@context", "https://schema.org");
        schema.put("@type", "JobPosting");
        schema.put("title", nonBlank(job.getTitle(), "Job Opportunity"));
        schema.put("description", "<p>" + escapeHtml(buildPlainDescription(job, company, location, tagsCsv)) + "</p>");
        schema.put("identifier", identifier);
        schema.put("datePosted", datePosted);
        schema.put("validThrough", validThrough);
        schema.put("employmentType", mapEmploymentType(job.getType()));
        schema.put("directApply", true);
        schema.put("hiringOrganization", hiringOrg);
        schema.put("jobLocation", place);

        Map<String, Object> salarySchema = buildBaseSalarySchema(salaryText);
        if (salarySchema != null) {
            schema.put("baseSalary", salarySchema);
        }

        if (location.toLowerCase(Locale.ROOT).contains("remote")) {
            schema.put("jobLocationType", "TELECOMMUTE");
            Map<String, Object> req = new LinkedHashMap<>();
            req.put("@type", "Country");
            req.put("name", "India");
            schema.put("applicantLocationRequirements", req);
        }

        if (job.getTags() != null && !job.getTags().isEmpty()) {
            schema.put("skills", tagsCsv);
        }
        return schema;
    }

    public static Map<String, Object> buildBaseSalarySchema(String salaryText) {
        if (salaryText == null || salaryText.isBlank()) {
            return null;
        }
        Matcher m = NUMBER_PATTERN.matcher(salaryText.replace(",", ""));
        List<Double> nums = new ArrayList<>();
        while (m.find()) {
            try {
                nums.add(Double.parseDouble(m.group(1)));
            } catch (NumberFormatException ignored) {
            }
        }
        if (nums.isEmpty()) {
            return null;
        }

        String lower = salaryText.toLowerCase(Locale.ROOT);
        double multiplier = 1.0;
        if (lower.contains("lpa") || lower.contains("lac") || lower.contains("lakh")) {
            multiplier = 100000.0;
        } else if (Pattern.compile("\\d+\\s*k\\b").matcher(lower).find()) {
            multiplier = 1000.0;
        }

        String unitText = "YEAR";
        if (lower.contains("month") || lower.contains("/mo") || lower.contains(" pm")) {
            unitText = "MONTH";
        } else if (lower.contains("hour") || lower.contains("/hr")) {
            unitText = "HOUR";
        }

        Map<String, Object> qValue = new LinkedHashMap<>();
        qValue.put("@type", "QuantitativeValue");
        if (nums.size() >= 2 && nums.get(1) > nums.get(0)) {
            qValue.put("minValue", Math.round(nums.get(0) * multiplier));
            qValue.put("maxValue", Math.round(nums.get(1) * multiplier));
        } else {
            qValue.put("value", Math.round(nums.get(0) * multiplier));
        }
        qValue.put("unitText", unitText);

        Map<String, Object> monetary = new LinkedHashMap<>();
        monetary.put("@type", "MonetaryAmount");
        monetary.put("currency", "INR");
        monetary.put("value", qValue);
        return monetary;
    }

    private static Map<String, Object> buildPostalAddress(String locality) {
        Map<String, Object> addr = new LinkedHashMap<>();
        addr.put("@type", "PostalAddress");
        addr.put("streetAddress", "Old No.36, New No.109, Third Floor, No.3C MTH Road, DL Complex, Villivakkam");
        addr.put("addressLocality", locality);
        addr.put("addressRegion", "Tamil Nadu");
        addr.put("postalCode", "600049");
        addr.put("addressCountry", "IN");
        return addr;
    }

    private static String mapEmploymentType(String typeStr) {
        String upper = typeStr != null ? typeStr.toUpperCase(Locale.ROOT) : "";
        if (upper.contains("PART")) return "PART_TIME";
        if (upper.contains("INTERN")) return "INTERN";
        if (upper.contains("CONTRACT")) return "CONTRACTOR";
        return "FULL_TIME";
    }

    private static String buildPlainDescription(Job job, String company, String location, String tagsCsv) {
        if (job.getDescription() != null && !job.getDescription().isBlank()) {
            return job.getDescription().trim();
        }
        return "Career opportunity for " + nonBlank(job.getTitle(), "Software Role")
                + " at " + company + " in " + location + ". Required skills: " + tagsCsv + ".";
    }

    public static String getJobPath(Job job) {
        if (job == null || job.getId() == null) return "/jobs";
        String slug = SitemapService.toSlug(
                nonBlank(job.getTitle(), "") + "-" + nonBlank(job.getLocation(), "chennai")
        );
        return "/jobs/" + job.getId() + (slug.isEmpty() ? "" : "-" + slug);
    }

    private static Long parseLeadingId(String segment) {
        if (segment == null || segment.isBlank()) return null;
        String idPart = segment.split("-")[0];
        try {
            return Long.parseLong(idPart);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static String normalizeRoutePath(String requestPath) {
        if (requestPath == null || requestPath.isBlank()) return "/";
        String trimmed = requestPath.trim();
        if (trimmed.length() > 1 && trimmed.endsWith("/")) {
            trimmed = trimmed.replaceAll("/+$", "");
        }
        return trimmed.isEmpty() ? "/" : trimmed;
    }

    private static String routeDashboardTitle(String path) {
        return switch (path) {
            case "/seeker-dashboard" -> "Job Seeker Dashboard | Shivani Technologies";
            case "/employer-dashboard" -> "Employer Dashboard | Shivani Technologies";
            case "/admin-dashboard" -> "Admin Dashboard | Shivani Technologies";
            case "/mobile-auth" -> "Mobile Sign In | Shivani Technologies";
            case "/reset-password" -> "Reset Password | Shivani Technologies";
            default -> "Shivani Technologies";
        };
    }

    private static boolean containsIgnoreCase(String haystack, String needle) {
        if (haystack == null || needle == null || needle.isBlank()) return false;
        return haystack.toLowerCase(Locale.ROOT).contains(needle.toLowerCase(Locale.ROOT));
    }

    private static boolean hasTagContaining(Job job, String needle) {
        if (job.getTags() == null || needle == null || needle.isBlank()) return false;
        String n = needle.toLowerCase(Locale.ROOT);
        for (String tag : job.getTags()) {
            if (tag != null && tag.toLowerCase(Locale.ROOT).contains(n)) {
                return true;
            }
        }
        return false;
    }

    private static String safeLower(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT);
    }

    private static String nonBlank(String value, String fallback) {
        return (value != null && !value.isBlank()) ? value.trim() : fallback;
    }

    private static String escapeHtml(String input) {
        if (input == null) return "";
        return input.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    @SuppressWarnings("unchecked")
    private static String toJson(Object value) {
        if (value == null) return "null";
        if (value instanceof Boolean || value instanceof Number) return value.toString();
        if (value instanceof String str) {
            StringBuilder sb = new StringBuilder(str.length() + 4);
            sb.append('"');
            for (int i = 0; i < str.length(); i++) {
                char c = str.charAt(i);
                switch (c) {
                    case '"' -> sb.append("\\\"");
                    case '\\' -> sb.append("\\\\");
                    case '\b' -> sb.append("\\b");
                    case '\f' -> sb.append("\\f");
                    case '\n' -> sb.append("\\n");
                    case '\r' -> sb.append("\\r");
                    case '\t' -> sb.append("\\t");
                    case '<' -> sb.append("\\u003c");
                    case '>' -> sb.append("\\u003e");
                    default -> {
                        if (c < 0x20) {
                            sb.append(String.format("\\u%04x", (int) c));
                        } else {
                            sb.append(c);
                        }
                    }
                }
            }
            sb.append('"');
            return sb.toString();
        }
        if (value instanceof Map<?, ?> map) {
            StringBuilder sb = new StringBuilder("{");
            boolean first = true;
            for (Map.Entry<?, ?> entry : map.entrySet()) {
                if (!first) sb.append(',');
                first = false;
                sb.append(toJson(String.valueOf(entry.getKey()))).append(':').append(toJson(entry.getValue()));
            }
            return sb.append('}').toString();
        }
        if (value instanceof Collection<?> col) {
            StringBuilder sb = new StringBuilder("[");
            boolean first = true;
            for (Object item : col) {
                if (!first) sb.append(',');
                first = false;
                sb.append(toJson(item));
            }
            return sb.append(']').toString();
        }
        return toJson(value.toString());
    }
}
