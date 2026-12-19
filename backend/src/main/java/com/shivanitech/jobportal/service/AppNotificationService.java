package com.shivanitech.jobportal.service;

import com.shivanitech.jobportal.model.Application;
import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.Notification;
import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.TestResult;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.repository.ApplicationRepository;
import com.shivanitech.jobportal.repository.JobRepository;
import com.shivanitech.jobportal.repository.NotificationRepository;
import com.shivanitech.jobportal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class AppNotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private ApplicationRepository applicationRepository;

    @Autowired(required = false)
    private FirebaseMessagingService firebaseMessagingService;

    private Notification saveAndDispatch(
            User recipient,
            String title,
            String message,
            String type,
            Long jobId,
            Long applicationId,
            String targetScreen,
            String soundKey
    ) {
        if (recipient == null || recipient.getId() == null) {
            return null;
        }
        Notification n = new Notification();
        n.setUser(recipient);
        n.setTitle(title);
        n.setMessage(message);
        n.setType(type);
        n.setJobId(jobId);
        n.setApplicationId(applicationId);
        n.setTargetScreen(targetScreen);
        n.setSoundKey(soundKey);
        n.setRead(false);
        n.setCreatedAt(LocalDateTime.now());

        Notification saved = notificationRepository.save(n);

        if (firebaseMessagingService != null
                && recipient.getFcmToken() != null
                && !recipient.getFcmToken().isBlank()) {
            Map<String, String> data = new HashMap<>();
            data.put("type", type != null ? type : "INFO");
            data.put("targetScreen", targetScreen != null ? targetScreen : "Notifications");
            data.put("soundKey", soundKey != null ? soundKey : "job");
            if (saved.getId() != null) data.put("notificationId", String.valueOf(saved.getId()));
            if (jobId != null) data.put("jobId", String.valueOf(jobId));
            if (applicationId != null) data.put("applicationId", String.valueOf(applicationId));

            String channelId = resolveChannelId(soundKey);
            String soundRes = resolveSoundResource(soundKey);
            firebaseMessagingService.sendPushNotification(
                    recipient.getFcmToken(),
                    title,
                    message,
                    channelId,
                    soundRes,
                    data
            );
        }
        return saved;
    }

    private static String resolveChannelId(String soundKey) {
        if ("welcome".equalsIgnoreCase(soundKey)) return "shivani_ch_welcome_v2";
        if ("status".equalsIgnoreCase(soundKey)) return "shivani_ch_status_v2";
        if ("admin".equalsIgnoreCase(soundKey)) return "shivani_ch_admin_v2";
        if ("digest".equalsIgnoreCase(soundKey)) return "shivani_ch_digest_v2";
        return "shivani_ch_jobs_v2";
    }

    private static String resolveSoundResource(String soundKey) {
        if ("welcome".equalsIgnoreCase(soundKey)) return "shivani_welcome";
        if ("status".equalsIgnoreCase(soundKey)) return "shivani_status_update";
        if ("admin".equalsIgnoreCase(soundKey)) return "shivani_admin_alert";
        if ("digest".equalsIgnoreCase(soundKey)) return "shivani_digest";
        return "shivani_job_alert";
    }

    private static String firstName(User user) {
        if (user == null || user.getName() == null || user.getName().isBlank()) {
            return "there";
        }
        return user.getName().trim().split("\\s+")[0];
    }

    private static String safeText(String val, String fallback) {
        return (val != null && !val.trim().isEmpty()) ? val.trim() : fallback;
    }

    @Async
    public void notifyWelcomeUser(User user) {
        if (user == null || user.getId() == null) return;
        String fname = firstName(user);
        String city = safeText(user.getLocation(), "India");
        String title = "Welcome to Shivani Tech, " + fname + "!";
        String message = String.format(
                Locale.ROOT,
                "Welcome aboard %s! Your career profile in %s is active. Add Top Skills, Education & complete a Skill Assessment to stand out to top recruiters.",
                fname,
                city
        );
        saveAndDispatch(user, title, message, "WELCOME", null, null, "Home", "welcome");
    }

    @Async
    public void notifyAdminsNewUser(User newUser) {
        if (newUser == null) return;
        List<User> admins = userRepository.findByRole(Role.ADMIN.name());
        String roleName = newUser.getRole() != null ? newUser.getRole().name() : "SEEKER";
        String displayName = safeText(newUser.getName(), newUser.getEmail());
        String locOrComp = "EMPLOYER".equalsIgnoreCase(roleName)
                ? safeText(newUser.getCompanyName(), "Employer")
                : safeText(newUser.getLocation(), "Location not specified");

        String title = "EMPLOYER".equalsIgnoreCase(roleName)
                ? "New Employer Pending Approval"
                : "New Job Seeker Joined";

        String message = "EMPLOYER".equalsIgnoreCase(roleName)
                ? String.format(Locale.ROOT, "New employer registered: %s (%s • %s). Review and approve in Admin Dashboard.", displayName, locOrComp, newUser.getEmail())
                : String.format(Locale.ROOT, "New job seeker registered: %s (%s) from %s.", displayName, newUser.getEmail(), locOrComp);

        for (User admin : admins) {
            if (newUser.getId() != null && newUser.getId().equals(admin.getId())) {
                continue;
            }
            saveAndDispatch(admin, title, message, "ADMIN_NEW_USER", null, null, "Notifications", "admin");
        }
    }

    @Async
    public void notifyJobCreated(Job job, User poster) {
        if (job == null) return;
        String jobTitle = safeText(job.getTitle(), "New Opportunity");
        String company = safeText(job.getCompany(), "Shivani Partner");
        String location = safeText(job.getLocation(), "India");
        String salary = safeText(job.getSalary(), "Competitive");
        String jobType = safeText(job.getType(), "Full-time");

        // Notify seekers with personalized match wording where possible
        List<User> seekers = userRepository.findByRole(Role.SEEKER.name());
        for (User seeker : seekers) {
            boolean matches = matchesJobPreferences(seeker, job);
            String title = matches ? "Job Match: " + jobTitle : "New Job: " + jobTitle;
            String message = matches
                    ? String.format(Locale.ROOT, "Matches your profile! '%s' at %s (%s • %s, %s). Apply early to stand out!", jobTitle, company, location, salary, jobType)
                    : String.format(Locale.ROOT, "%s posted a new %s opening: '%s' in %s (%s). Tap to view details and apply.", company, jobType, jobTitle, location, salary);

            saveAndDispatch(seeker, title, message, "NEW_JOB", job.getId(), null, "JobDetails", "job");
        }

        // Notify admins
        String posterName = poster != null ? safeText(poster.getName(), poster.getEmail()) : company;
        String adminTitle = "New Job Added";
        String adminMessage = String.format(
                Locale.ROOT,
                "New job posted: '%s' at %s (%s • %s) by %s.",
                jobTitle, company, location, salary, posterName
        );
        List<User> admins = userRepository.findByRole(Role.ADMIN.name());
        for (User admin : admins) {
            saveAndDispatch(admin, adminTitle, adminMessage, "ADMIN_NEW_JOB", job.getId(), null, "JobDetails", "admin");
        }
    }

    @Async
    public void notifyApplicationCreated(Application app) {
        if (app == null || app.getJob() == null || app.getSeeker() == null) return;
        Job job = app.getJob();
        User seeker = app.getSeeker();
        String jobTitle = safeText(job.getTitle(), "Job Application");
        String company = safeText(job.getCompany(), "Hiring Partner");
        String location = safeText(job.getLocation(), "India");
        String seekerName = safeText(seeker.getName(), seeker.getEmail());

        // 1. Seeker application tracking confirmation
        String seekerTitle = "Application Tracked: " + jobTitle;
        String seekerMsg = String.format(
                Locale.ROOT,
                "You applied for '%s' at %s (%s). Tracker stage: PENDING — we'll alert you whenever recruiters view your resume or update status.",
                jobTitle, company, location
        );
        saveAndDispatch(seeker, seekerTitle, seekerMsg, "APPLICATION_SUBMITTED", job.getId(), app.getId(), "Track", "status");

        // 2. Employer notification (if distinct)
        User employer = job.getEmployer();
        if (employer != null && employer.getId() != null && !employer.getId().equals(seeker.getId())) {
            String empTitle = "New Applicant: " + seekerName;
            String empMsg = String.format(
                    Locale.ROOT,
                    "%s (%s) applied for '%s' in %s. Review their profile & resume now.",
                    seekerName, safeText(seeker.getLocation(), "India"), jobTitle, location
            );
            saveAndDispatch(employer, empTitle, empMsg, "NEW_APPLICATION", job.getId(), app.getId(), "Notifications", "admin");
        }

        // 3. Admin notification (excluding self-apply duplicate)
        List<User> admins = userRepository.findByRole(Role.ADMIN.name());
        String adminTitle = "New User Applied";
        String adminMsg = String.format(
                Locale.ROOT,
                "%s (%s) applied for '%s' at %s (%s).",
                seekerName, seeker.getEmail(), jobTitle, company, location
        );
        for (User admin : admins) {
            if (admin.getId() != null && !admin.getId().equals(seeker.getId())) {
                saveAndDispatch(admin, adminTitle, adminMsg, "ADMIN_NEW_APPLY", job.getId(), app.getId(), "Notifications", "admin");
            }
        }
    }

    @Async
    public void notifyApplicationStatusChanged(Application app, String newStatus, User updatedBy) {
        if (app == null || app.getSeeker() == null || app.getJob() == null) return;
        User seeker = app.getSeeker();
        Job job = app.getJob();
        String status = safeText(newStatus, "UPDATED").toUpperCase(Locale.ROOT);
        String fname = firstName(seeker);
        String seekerName = safeText(seeker.getName(), seeker.getEmail());
        String jobTitle = safeText(job.getTitle(), "your application");
        String company = safeText(job.getCompany(), "the employer");

        String title;
        String message;

        switch (status) {
            case "RESUME VIEWED":
                title = "Resume Viewed: " + jobTitle;
                message = String.format(Locale.ROOT, "Good news %s! %s just viewed your resume for '%s'. Stay reachable for next steps.", fname, company, jobTitle);
                break;
            case "CONTACT VIEWED":
                title = "Recruiter Viewed Contact";
                message = String.format(Locale.ROOT, "%s viewed your phone & email for '%s'. Expect a recruiter call or message soon!", company, jobTitle);
                break;
            case "SHORTLISTED":
                title = "Shortlisted: " + jobTitle + "!";
                message = String.format(Locale.ROOT, "Congratulations %s! %s shortlisted your profile for '%s'. Open Track Applications to follow interview updates.", fname, company, jobTitle);
                break;
            case "ACCEPTED":
                title = "Application Accepted!";
                message = String.format(Locale.ROOT, "Awesome news %s! %s accepted your application for '%s'. Check your Invites & Email for onboarding details.", fname, company, jobTitle);
                break;
            case "REJECTED":
                title = "Application Update: " + jobTitle;
                message = String.format(Locale.ROOT, "Update from %s regarding '%s': they proceeded with another candidate this round. Keep applying — new matching openings are live!", company, jobTitle);
                break;
            default:
                title = "Status Updated: " + status;
                message = String.format(Locale.ROOT, "Hi %s, your application status for '%s' at %s changed to %s.", fname, jobTitle, company, status);
                break;
        }

        saveAndDispatch(seeker, title, message, "STATUS_UPDATE", job.getId(), app.getId(), "Track", "status");

        // Notify admins about status transitions triggered by employers (or another actor)
        List<User> admins = userRepository.findByRole(Role.ADMIN.name());
        String adminTitle = "Application Status: " + status;
        String adminMsg = String.format(
                Locale.ROOT,
                "%s updated %s's application for '%s' (%s) to %s.",
                company, seekerName, jobTitle, company, status
        );
        for (User admin : admins) {
            boolean isActor = updatedBy != null && admin.getId() != null && admin.getId().equals(updatedBy.getId());
            boolean isSameSeeker = admin.getId() != null && admin.getId().equals(seeker.getId());
            if (!isActor && !isSameSeeker) {
                saveAndDispatch(admin, adminTitle, adminMsg, "ADMIN_STATUS_UPDATE", job.getId(), app.getId(), "Notifications", "admin");
            }
        }
    }

    @Async
    public void notifyTestCompleted(User user, TestResult result) {
        if (user == null || result == null) return;
        int score = result.getScore();
        int total = Math.max(1, result.getTotalQuestions());
        int pct = (int) Math.round((score * 100.0) / total);
        String testTitle = safeText(result.getTestTitle(), "Technical Assessment");
        String fname = firstName(user);
        String userName = safeText(user.getName(), user.getEmail());

        String feedback = pct >= 80
                ? "Outstanding score! Top recruiters notice verified high scorers."
                : pct >= 50
                ? "Solid performance! Keep polishing your skills."
                : "Thanks for completing the assessment — practice and retake anytime!";

        String seekerTitle = "Assessment Completed: " + testTitle;
        String seekerMsg = String.format(
                Locale.ROOT,
                "Hi %s, you scored %d/%d (%d%%) in %s. %s",
                fname, score, total, pct, testTitle, feedback
        );
        saveAndDispatch(user, seekerTitle, seekerMsg, "TEST_COMPLETED", null, null, "Notifications", "status");

        List<User> admins = userRepository.findByRole(Role.ADMIN.name());
        String adminTitle = "User Completed Skill Test";
        String adminMsg = String.format(
                Locale.ROOT,
                "%s (%s) completed '%s' with score %d/%d (%d%%).",
                userName, user.getEmail(), testTitle, score, total, pct
        );
        for (User admin : admins) {
            if (admin.getId() != null && !admin.getId().equals(user.getId())) {
                saveAndDispatch(admin, adminTitle, adminMsg, "ADMIN_USER_TEST", null, null, "Notifications", "admin");
            }
        }
    }

    public void notifyDigestForAllUsers(String cadence) {
        String normalized = cadence != null ? cadence.trim().toUpperCase(Locale.ROOT) : "DAILY";
        List<Job> allJobs = jobRepository.findAll();
        long totalJobs = allJobs.size();
        long totalUsers = userRepository.count();
        long totalApps = applicationRepository.count();

        String type = normalized + "_DIGEST";
        String periodWord = "MONTHLY".equals(normalized) ? "Monthly"
                : "WEEKLY".equals(normalized) ? "Weekly" : "Daily";

        for (User user : userRepository.findAll()) {
            if (user.getRole() == Role.ADMIN) {
                String adminTitle = periodWord + " Platform Digest";
                String adminMsg = String.format(
                        Locale.ROOT,
                        "%s summary: %d active jobs, %d applications, and %d registered users on Shivani Tech.",
                        periodWord, totalJobs, totalApps, totalUsers
                );
                saveAndDispatch(user, adminTitle, adminMsg, type, null, null, "Notifications", "digest");
            } else if (user.getRole() == Role.SEEKER) {
                long matchCount = allJobs.stream().filter(j -> matchesJobPreferences(user, j)).count();
                long myApps = user.getId() != null ? applicationRepository.findBySeekerId(user.getId()).size() : 0;
                String fname = firstName(user);
                String seekerTitle = periodWord + " Job & Career Digest";
                String seekerMsg = String.format(
                        Locale.ROOT,
                        "Hi %s! %d active jobs (%d tailored to you) are open on Shivani Tech, with %d submitted application(s) in your tracker.",
                        fname, totalJobs, matchCount > 0 ? matchCount : totalJobs, myApps
                );
                saveAndDispatch(user, seekerTitle, seekerMsg, type, null, null, "Home", "digest");
            }
        }
    }

    private static boolean matchesJobPreferences(User seeker, Job job) {
        if (seeker == null || job == null) return false;
        if (seeker.getJobRole() != null && !seeker.getJobRole().isBlank() && job.getTitle() != null) {
            if (job.getTitle().toLowerCase(Locale.ROOT).contains(seeker.getJobRole().trim().toLowerCase(Locale.ROOT))) {
                return true;
            }
        }
        if (seeker.getLocation() != null && !seeker.getLocation().isBlank() && job.getLocation() != null) {
            if (job.getLocation().toLowerCase(Locale.ROOT).contains(seeker.getLocation().trim().toLowerCase(Locale.ROOT))) {
                return true;
            }
        }
        if (seeker.getSkills() != null && !seeker.getSkills().isBlank() && job.getTags() != null) {
            String[] skills = seeker.getSkills().toLowerCase(Locale.ROOT).split(",");
            for (String tag : job.getTags()) {
                if (tag == null) continue;
                String lowerTag = tag.toLowerCase(Locale.ROOT);
                for (String s : skills) {
                    String clean = s.trim();
                    if (!clean.isEmpty() && lowerTag.contains(clean)) {
                        return true;
                    }
                }
            }
        }
        return false;
    }
}
