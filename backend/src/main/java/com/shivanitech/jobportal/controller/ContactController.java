package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.model.ContactMessage;
import com.shivanitech.jobportal.repository.ContactMessageRepository;
import com.shivanitech.jobportal.service.EmailService;
import com.shivanitech.jobportal.service.SnsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.concurrent.CompletableFuture;

@RestController
@RequestMapping("/api/contact")
@CrossOrigin(origins = "*")
public class ContactController {

    @Autowired
    private SnsService snsService;

    @Autowired
    private EmailService emailService;

    @Autowired
    private ContactMessageRepository contactMessageRepository;

    @PostMapping
    public ResponseEntity<?> submitContactForm(@RequestBody Map<String, String> contactData) {
        String name = contactData != null && contactData.get("name") != null ? contactData.get("name").trim() : "";
        String email = contactData != null && contactData.get("email") != null ? contactData.get("email").trim() : "";
        String phone = contactData != null && contactData.get("phone") != null ? contactData.get("phone").trim() : "";
        String subject = contactData != null && contactData.get("subject") != null ? contactData.get("subject").trim() : "";
        String message = contactData != null && contactData.get("message") != null ? contactData.get("message").trim() : "";

        if (name.isEmpty() || email.isEmpty() || message.isEmpty()) {
            return ResponseEntity.badRequest().body("Name, email, and message are required.");
        }

        // Save inquiry to MongoDB first so it is never lost
        ContactMessage contactMessage = new ContactMessage();
        contactMessage.setName(name);
        contactMessage.setEmail(email);
        contactMessage.setPhone(phone);
        contactMessage.setSubject(subject);
        contactMessage.setMessage(message);
        contactMessageRepository.save(contactMessage);

        // Notify admins asynchronously via SMS (if AWS creds exist) and email
        final String adminSmsText = String.format(
                "New Contact Inquiry!\nName: %s\nEmail: %s\nPhone: %s\nSubject: %s\nMsg: %s",
                name, email, phone, subject, message
        );
        final String emailSubject = subject.isEmpty()
                ? "New Contact Inquiry from " + name
                : "Contact Inquiry: " + subject;
        final String emailHtml = String.format(
                "<h3>New Contact Form Submission</h3><p><strong>Name:</strong> %s</p><p><strong>Email:</strong> %s</p><p><strong>Phone:</strong> %s</p><p><strong>Subject:</strong> %s</p><p><strong>Message:</strong><br/>%s</p>",
                escapeHtml(name), escapeHtml(email), escapeHtml(phone), escapeHtml(subject), escapeHtml(message)
        );

        CompletableFuture.runAsync(() -> {
            String[] adminNumbers = {"+918072628827", "+918870242873", "+919790704999"};
            for (String adminNumber : adminNumbers) {
                try {
                    snsService.sendSms(adminNumber, adminSmsText);
                } catch (Exception e) {
                    System.err.println("SMS notification skipped for " + adminNumber + ": " + e.getMessage());
                }
            }
            try {
                emailService.sendCustomHtmlEmail("shivanitechnologies6@gmail.com", emailSubject, emailHtml);
            } catch (Exception e) {
                System.err.println("Contact email notification failed: " + e.getMessage());
            }
        });

        return ResponseEntity.ok("Message sent successfully");
    }

    private String escapeHtml(String value) {
        if (value == null) return "";
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;");
    }
}
