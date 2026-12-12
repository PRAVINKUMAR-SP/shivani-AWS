package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.model.AdminMail;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Repository
public class AdminMailRepository {

    private static final String COLLECTION = "admin_mails";

    @Autowired
    private MongoDatabaseService mongoService;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public AdminMail save(AdminMail mail) {
        if (mail.getId() == null) {
            mail.setId(mongoService.nextId(COLLECTION));
        }
        if (mail.getSentAt() == null) {
            mail.setSentAt(LocalDateTime.now());
        }
        Document doc = toDocument(mail);
        col().replaceOne(Filters.eq("_id", mail.getId()), doc, new ReplaceOptions().upsert(true));
        return mail;
    }

    public Optional<AdminMail> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        return Optional.ofNullable(fromDocument(doc));
    }

    public List<AdminMail> findAll() {
        List<AdminMail> list = new ArrayList<>();
        for (Document doc : col().find()) {
            AdminMail m = fromDocument(doc);
            if (m != null) list.add(m);
        }
        return list;
    }

    public List<AdminMail> findAllByOrderBySentAtDesc() {
        List<AdminMail> list = findAll();
        list.sort(Comparator.comparing(
                AdminMail::getSentAt,
                Comparator.nullsLast(Comparator.reverseOrder())
        ));
        return list;
    }

    private AdminMail fromDocument(Document doc) {
        if (doc == null) return null;
        AdminMail m = new AdminMail();
        m.setId(MongoCodec.toLong(doc, "_id"));
        m.setRecipientEmail(doc.getString("recipientEmail"));
        m.setSubject(doc.getString("subject"));
        m.setContent(doc.getString("content"));
        m.setSentAt(MongoCodec.toLocalDateTime(doc, "sentAt"));
        return m;
    }

    private Document toDocument(AdminMail m) {
        return new Document("_id", m.getId())
                .append("sqlId", m.getId())
                .append("recipientEmail", m.getRecipientEmail())
                .append("subject", m.getSubject())
                .append("content", m.getContent())
                .append("sentAt", MongoCodec.formatDateTime(m.getSentAt()));
    }
}
