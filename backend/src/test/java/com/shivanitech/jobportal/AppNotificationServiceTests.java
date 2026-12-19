package com.shivanitech.jobportal;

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
import com.shivanitech.jobportal.service.AppNotificationService;
import com.shivanitech.jobportal.service.FirebaseMessagingService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppNotificationServiceTests {

    @Mock
    NotificationRepository notificationRepository;

    @Mock
    UserRepository userRepository;

    @Mock
    JobRepository jobRepository;

    @Mock
    ApplicationRepository applicationRepository;

    @Mock
    FirebaseMessagingService firebaseMessagingService;

    @InjectMocks
    AppNotificationService appNotificationService;

    @Test
    void notifiesWelcomeAndAdminsOnNewUser() {
        User seeker = new User();
        seeker.setId(10L);
        seeker.setName("Pravin Kumar");
        seeker.setEmail("pravin@example.com");
        seeker.setRole(Role.SEEKER);
        seeker.setLocation("Chennai");

        User admin = new User();
        admin.setId(1L);
        admin.setName("Admin");
        admin.setEmail("admin@shivanitech.in");
        admin.setRole(Role.ADMIN);

        when(userRepository.findByRole("ADMIN")).thenReturn(List.of(admin));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> {
            Notification n = inv.getArgument(0);
            n.setId(99L);
            return n;
        });

        appNotificationService.notifyWelcomeUser(seeker);
        appNotificationService.notifyAdminsNewUser(seeker);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository, times(2)).save(captor.capture());

        Notification welcome = captor.getAllValues().get(0);
        assertEquals("WELCOME", welcome.getType());
        assertEquals("welcome", welcome.getSoundKey());
        assertTrue(welcome.getMessage().contains("Chennai"));

        Notification adminNotif = captor.getAllValues().get(1);
        assertEquals("ADMIN_NEW_USER", adminNotif.getType());
        assertEquals("admin", adminNotif.getSoundKey());
        assertTrue(adminNotif.getMessage().contains("Pravin Kumar"));
    }

    @Test
    void notifiesMatchedSeekersAndAdminsOnNewJob() {
        User seeker = new User();
        seeker.setId(2L);
        seeker.setName("Ananya");
        seeker.setRole(Role.SEEKER);
        seeker.setSkills("React Native, Java");
        seeker.setLocation("Chennai");

        User admin = new User();
        admin.setId(1L);
        admin.setName("Admin");
        admin.setRole(Role.ADMIN);

        User employer = new User();
        employer.setId(3L);
        employer.setName("HR Lead");
        employer.setRole(Role.EMPLOYER);

        Job job = new Job();
        job.setId(55L);
        job.setTitle("React Native Developer");
        job.setCompany("Shivani Tech");
        job.setLocation("Chennai");
        job.setSalary("8 LPA");
        job.setType("Full-time");
        job.setTags(List.of("React Native"));
        job.setEmployer(employer);

        when(userRepository.findByRole("SEEKER")).thenReturn(List.of(seeker));
        when(userRepository.findByRole("ADMIN")).thenReturn(List.of(admin));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        appNotificationService.notifyJobCreated(job, employer);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository, times(2)).save(captor.capture());

        Notification seekerNotif = captor.getAllValues().get(0);
        assertEquals("NEW_JOB", seekerNotif.getType());
        assertEquals(55L, seekerNotif.getJobId());
        assertEquals("JobDetails", seekerNotif.getTargetScreen());
        assertEquals("job", seekerNotif.getSoundKey());
        assertTrue(seekerNotif.getTitle().contains("Job Match"));

        Notification adminNotif = captor.getAllValues().get(1);
        assertEquals("ADMIN_NEW_JOB", adminNotif.getType());
        assertEquals("admin", adminNotif.getSoundKey());
    }

    @Test
    void notifiesSeekerTrackerStatusChangeTestAndDigestsDynamically() {
        User seeker = new User();
        seeker.setId(2L);
        seeker.setName("Pravin Kumar");
        seeker.setEmail("pravin@example.com");
        seeker.setRole(Role.SEEKER);

        User admin = new User();
        admin.setId(1L);
        admin.setName("Admin");
        admin.setEmail("admin@shivanitech.in");
        admin.setRole(Role.ADMIN);

        User employer = new User();
        employer.setId(3L);
        employer.setName("Employer");
        employer.setRole(Role.EMPLOYER);

        Job job = new Job();
        job.setId(77L);
        job.setTitle("Java Backend Engineer");
        job.setCompany("CloudCorp");
        job.setLocation("Chennai");
        job.setEmployer(employer);

        Application app = new Application();
        app.setId(301L);
        app.setJob(job);
        app.setSeeker(seeker);

        when(userRepository.findByRole("ADMIN")).thenReturn(List.of(admin));
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        appNotificationService.notifyApplicationCreated(app);
        appNotificationService.notifyApplicationStatusChanged(app, "SHORTLISTED", employer);

        TestResult result = new TestResult();
        result.setScore(18);
        result.setTotalQuestions(20);
        result.setTestTitle("Java Full Stack");
        appNotificationService.notifyTestCompleted(seeker, result);

        when(jobRepository.findAll()).thenReturn(List.of(job));
        when(userRepository.findAll()).thenReturn(List.of(seeker, admin));
        when(userRepository.count()).thenReturn(2L);
        when(applicationRepository.count()).thenReturn(1L);
        when(applicationRepository.findBySeekerId(2L)).thenReturn(List.of(app));
        appNotificationService.notifyDigestForAllUsers("DAILY");

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository, atLeast(8)).save(captor.capture());

        List<Notification> saved = captor.getAllValues();
        assertTrue(saved.stream().anyMatch(n -> "APPLICATION_SUBMITTED".equals(n.getType()) && "Track".equals(n.getTargetScreen())));
        assertTrue(saved.stream().anyMatch(n -> "ADMIN_NEW_APPLY".equals(n.getType())));
        assertTrue(saved.stream().anyMatch(n -> "STATUS_UPDATE".equals(n.getType()) && n.getMessage().contains("shortlisted")));
        assertTrue(saved.stream().anyMatch(n -> "TEST_COMPLETED".equals(n.getType()) && n.getMessage().contains("90%")));
        assertTrue(saved.stream().anyMatch(n -> "ADMIN_USER_TEST".equals(n.getType())));
        assertTrue(saved.stream().anyMatch(n -> "DAILY_DIGEST".equals(n.getType()) && "digest".equals(n.getSoundKey())));
    }
}
