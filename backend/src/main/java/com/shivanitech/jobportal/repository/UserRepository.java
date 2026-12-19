package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.Projections;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.model.Role;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Repository
public class UserRepository {

    private static final String COLLECTION = "User";

    @Autowired
    private MongoDatabaseService mongoService;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public User save(User user) {
        if (user.getId() == null) {
            user.setId(mongoService.nextId(COLLECTION));
        }
        if (user.getCreatedAt() == null) {
            user.setCreatedAt(LocalDateTime.now());
        }
        if (user.getIsApproved() == null) {
            user.setIsApproved(Boolean.TRUE);
        }
        Document doc = toDocument(user);
        col().replaceOne(Filters.eq("_id", user.getId()), doc, new ReplaceOptions().upsert(true));
        return user;
    }

    public Optional<User> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        return Optional.ofNullable(fromDocument(doc));
    }

    public List<User> findAll() {
        List<User> users = new ArrayList<>();
        for (Document doc : col().find()) {
            User u = fromDocument(doc);
            if (u != null) users.add(u);
        }
        return users;
    }

    public Map<Long, User> findMapByIds(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) return Collections.emptyMap();
        Set<Long> uniqueIds = ids.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        if (uniqueIds.isEmpty()) return Collections.emptyMap();
        List<User> found = new ArrayList<>();
        for (Document doc : col().find(Filters.in("_id", uniqueIds))) {
            User u = fromDocument(doc);
            if (u != null) found.add(u);
        }
        return found.stream().collect(Collectors.toMap(User::getId, Function.identity(), (a, b) -> a));
    }

    public void deleteById(Long id) {
        if (id != null) {
            col().deleteOne(Filters.eq("_id", id));
        }
    }

    public long count() {
        return col().countDocuments();
    }

    public long countByRole(Role role) {
        if (role == null) return 0L;
        return col().countDocuments(Filters.eq("role", role.name()));
    }

    public List<LocalDateTime> findCreatedDates() {
        List<LocalDateTime> dates = new ArrayList<>();
        for (Document doc : col().find().projection(Projections.include("createdAt"))) {
            LocalDateTime dt = MongoCodec.toLocalDateTime(doc, "createdAt");
            dates.add(dt != null ? dt : LocalDateTime.now());
        }
        return dates;
    }

    public Optional<User> findByEmail(String email) {
        return findFirstByEmailIgnoreCase(email);
    }

    public Optional<User> findFirstByEmailIgnoreCase(String email) {
        if (email == null || email.trim().isEmpty()) return Optional.empty();
        String trimmed = email.trim();
        Document exact = col().find(Filters.eq("email", trimmed)).first();
        if (exact != null) {
            return Optional.ofNullable(fromDocument(exact));
        }
        Pattern ciPattern = Pattern.compile("^" + Pattern.quote(trimmed) + "$", Pattern.CASE_INSENSITIVE);
        Document doc = col().find(Filters.regex("email", ciPattern)).first();
        return Optional.ofNullable(fromDocument(doc));
    }

    public List<User> findByRole(String role) {
        if (role == null) return Collections.emptyList();
        List<User> users = new ArrayList<>();
        for (Document doc : col().find(Filters.eq("role", role.toUpperCase(Locale.ROOT)))) {
            User u = fromDocument(doc);
            if (u != null) users.add(u);
        }
        return users;
    }

    private Document toDocument(User u) {
        return new Document("_id", u.getId())
                .append("sqlId", u.getId())
                .append("email", u.getEmail())
                .append("password", u.getPassword())
                .append("role", u.getRole() != null ? u.getRole().name() : null)
                .append("name", u.getName())
                .append("phoneNo", u.getPhoneNo())
                .append("resumeUrl", u.getResumeUrl())
                .append("skills", u.getSkills())
                .append("jobRole", u.getJobRole())
                .append("location", u.getLocation())
                .append("companyName", u.getCompanyName())
                .append("companyDescription", u.getCompanyDescription())
                .append("profilePicUrl", u.getProfilePicUrl())
                .append("isApproved", u.getIsApproved())
                .append("status", u.getStatus())
                .append("collegeName", u.getCollegeName())
                .append("course", u.getCourse())
                .append("department", u.getDepartment())
                .append("cgpa", u.getCgpa())
                .append("aboutMe", u.getAboutMe())
                .append("fcmToken", u.getFcmToken())
                .append("createdAt", MongoCodec.formatDateTime(u.getCreatedAt()));
    }

    private User fromDocument(Document doc) {
        if (doc == null) return null;
        User u = new User();
        u.setId(MongoCodec.toLong(doc, "_id"));
        u.setEmail(doc.getString("email"));
        u.setPassword(doc.getString("password"));
        String roleStr = doc.getString("role");
        if (roleStr != null && !roleStr.isBlank()) {
            try {
                u.setRole(Role.valueOf(roleStr.trim().toUpperCase(Locale.ROOT)));
            } catch (IllegalArgumentException e) {
                u.setRole(Role.SEEKER);
            }
        }
        u.setName(doc.getString("name"));
        u.setPhoneNo(doc.getString("phoneNo"));
        u.setResumeUrl(doc.getString("resumeUrl"));
        u.setSkills(doc.getString("skills"));
        u.setJobRole(doc.getString("jobRole"));
        u.setLocation(doc.getString("location"));
        u.setCompanyName(doc.getString("companyName"));
        u.setCompanyDescription(doc.getString("companyDescription"));
        u.setProfilePicUrl(doc.getString("profilePicUrl"));
        u.setIsApproved(MongoCodec.toBoolean(doc, "isApproved", Boolean.TRUE));
        u.setStatus(doc.getString("status") != null ? doc.getString("status") : "PENDING");
        u.setCollegeName(doc.getString("collegeName"));
        u.setCourse(doc.getString("course"));
        u.setDepartment(doc.getString("department"));
        u.setCgpa(doc.getString("cgpa"));
        u.setAboutMe(doc.getString("aboutMe"));
        u.setFcmToken(doc.getString("fcmToken"));
        u.setCreatedAt(MongoCodec.toLocalDateTime(doc, "createdAt"));
        return u;
    }
}
