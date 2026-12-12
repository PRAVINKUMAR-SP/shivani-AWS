package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.model.TestResult;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;

@Repository
public class TestResultRepository {

    private static final String COLLECTION = "test-result";

    @Autowired
    private MongoDatabaseService mongoService;

    @Autowired
    private UserRepository userRepository;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public TestResult save(TestResult result) {
        if (result.getId() == null) {
            result.setId(mongoService.nextId(COLLECTION));
        }
        if (result.getCompletedAt() == null) {
            result.setCompletedAt(LocalDateTime.now());
        }
        Document doc = toDocument(result);
        col().replaceOne(Filters.eq("_id", result.getId()), doc, new ReplaceOptions().upsert(true));
        return result;
    }

    public Optional<TestResult> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        if (doc == null) return Optional.empty();
        List<TestResult> hydrated = hydrateResults(Collections.singletonList(doc));
        return hydrated.isEmpty() ? Optional.empty() : Optional.of(hydrated.get(0));
    }

    public List<TestResult> findAll() {
        List<Document> docs = new ArrayList<>();
        for (Document doc : col().find()) {
            docs.add(doc);
        }
        return hydrateResults(docs);
    }

    public boolean existsByUserId(Long userId) {
        return userId != null && col().countDocuments(Filters.eq("userId", userId)) > 0;
    }

    private List<TestResult> hydrateResults(List<Document> docs) {
        if (docs.isEmpty()) return Collections.emptyList();
        Set<Long> userIds = new HashSet<>();
        for (Document doc : docs) {
            Long uid = MongoCodec.toLong(doc, "userId");
            if (uid != null) userIds.add(uid);
        }
        Map<Long, User> users = userRepository.findMapByIds(userIds);

        List<TestResult> list = new ArrayList<>(docs.size());
        for (Document doc : docs) {
            TestResult t = new TestResult();
            t.setId(MongoCodec.toLong(doc, "_id"));
            t.setScore(MongoCodec.toInt(doc, "score", 0));
            t.setTotalQuestions(MongoCodec.toInt(doc, "totalQuestions", 0));
            t.setTestTitle(doc.getString("testTitle"));
            t.setCompletedAt(MongoCodec.toLocalDateTime(doc, "completedAt"));
            Long uid = MongoCodec.toLong(doc, "userId");
            if (uid != null) t.setUser(users.get(uid));
            list.add(t);
        }
        return list;
    }

    private Document toDocument(TestResult t) {
        User u = t.getUser();
        return new Document("_id", t.getId())
                .append("sqlId", t.getId())
                .append("userId", u != null ? u.getId() : null)
                .append("userEmail", u != null ? u.getEmail() : null)
                .append("userName", u != null ? u.getName() : null)
                .append("score", t.getScore())
                .append("totalQuestions", t.getTotalQuestions())
                .append("testTitle", t.getTestTitle())
                .append("completedAt", MongoCodec.formatDateTime(t.getCompletedAt()));
    }
}
