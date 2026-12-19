package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.model.Sorts;
import com.shivanitech.jobportal.model.Notification;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;

@Repository
public class NotificationRepository {

    private static final String COLLECTION = "notifications";

    @Autowired
    private MongoDatabaseService mongoService;

    @Autowired
    private UserRepository userRepository;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public Notification save(Notification notification) {
        if (notification.getId() == null) {
            notification.setId(mongoService.nextId(COLLECTION));
        }
        if (notification.getCreatedAt() == null) {
            notification.setCreatedAt(LocalDateTime.now());
        }
        Document doc = toDocument(notification);
        col().replaceOne(Filters.eq("_id", notification.getId()), doc, new ReplaceOptions().upsert(true));
        return notification;
    }

    public Optional<Notification> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        if (doc == null) return Optional.empty();
        List<Notification> hydrated = hydrateNotifications(Collections.singletonList(doc));
        return hydrated.isEmpty() ? Optional.empty() : Optional.of(hydrated.get(0));
    }

    public List<Notification> findAll() {
        return findWithFilter(null);
    }

    public List<Notification> findByUserOrderByCreatedAtDesc(User user) {
        if (user == null || user.getId() == null) return Collections.emptyList();
        List<Notification> list = new ArrayList<>();
        for (Document doc : col().find(Filters.eq("userId", user.getId()))
                .sort(Sorts.descending("createdAt", "_id"))) {
            list.add(mapDocument(doc, user));
        }
        return list;
    }

    private List<Notification> findWithFilter(Bson filter) {
        List<Document> docs = new ArrayList<>();
        var iterable = filter == null ? col().find() : col().find(filter);
        for (Document doc : iterable) {
            docs.add(doc);
        }
        return hydrateNotifications(docs);
    }

    private List<Notification> hydrateNotifications(List<Document> docs) {
        if (docs.isEmpty()) return Collections.emptyList();
        Set<Long> userIds = new HashSet<>();
        for (Document doc : docs) {
            Long uid = MongoCodec.toLong(doc, "userId");
            if (uid != null) userIds.add(uid);
        }
        Map<Long, User> users = userRepository.findMapByIds(userIds);

        List<Notification> list = new ArrayList<>(docs.size());
        for (Document doc : docs) {
            Long uid = MongoCodec.toLong(doc, "userId");
            User owner = uid != null ? users.get(uid) : null;
            list.add(mapDocument(doc, owner));
        }
        return list;
    }

    private Notification mapDocument(Document doc, User owner) {
        Notification n = new Notification();
        n.setId(MongoCodec.toLong(doc, "_id"));
        n.setTitle(doc.getString("title"));
        n.setMessage(doc.getString("message"));
        n.setType(doc.getString("type"));
        n.setJobId(MongoCodec.toLong(doc, "jobId"));
        n.setApplicationId(MongoCodec.toLong(doc, "applicationId"));
        n.setTargetScreen(doc.getString("targetScreen"));
        n.setSoundKey(doc.getString("soundKey"));
        n.setRead(Boolean.TRUE.equals(MongoCodec.toBoolean(doc, "isRead", Boolean.FALSE)));
        n.setCreatedAt(MongoCodec.toLocalDateTime(doc, "createdAt"));
        n.setUser(owner);
        return n;
    }

    private Document toDocument(Notification n) {
        User u = n.getUser();
        return new Document("_id", n.getId())
                .append("sqlId", n.getId())
                .append("userId", u != null ? u.getId() : null)
                .append("userEmail", u != null ? u.getEmail() : null)
                .append("title", n.getTitle())
                .append("message", n.getMessage())
                .append("type", n.getType())
                .append("jobId", n.getJobId())
                .append("applicationId", n.getApplicationId())
                .append("targetScreen", n.getTargetScreen())
                .append("soundKey", n.getSoundKey())
                .append("isRead", n.isRead())
                .append("createdAt", MongoCodec.formatDateTime(n.getCreatedAt()));
    }
}
