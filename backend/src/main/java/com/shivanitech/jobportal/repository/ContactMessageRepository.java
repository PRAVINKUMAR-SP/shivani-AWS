package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.model.ContactMessage;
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
public class ContactMessageRepository {

    private static final String COLLECTION = "contact_messages";

    @Autowired
    private MongoDatabaseService mongoService;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public ContactMessage save(ContactMessage msg) {
        if (msg.getId() == null) {
            msg.setId(mongoService.nextId(COLLECTION));
        }
        if (msg.getCreatedAt() == null) {
            msg.setCreatedAt(LocalDateTime.now());
        }
        Document doc = toDocument(msg);
        col().replaceOne(Filters.eq("_id", msg.getId()), doc, new ReplaceOptions().upsert(true));
        return msg;
    }

    public Optional<ContactMessage> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        return Optional.ofNullable(fromDocument(doc));
    }

    public List<ContactMessage> findAll() {
        List<ContactMessage> list = new ArrayList<>();
        for (Document doc : col().find()) {
            ContactMessage c = fromDocument(doc);
            if (c != null) list.add(c);
        }
        return list;
    }

    public List<ContactMessage> findAllByOrderByCreatedAtDesc() {
        List<ContactMessage> list = findAll();
        list.sort(Comparator.comparing(
                ContactMessage::getCreatedAt,
                Comparator.nullsLast(Comparator.reverseOrder())
        ));
        return list;
    }

    private ContactMessage fromDocument(Document doc) {
        if (doc == null) return null;
        ContactMessage c = new ContactMessage();
        c.setId(MongoCodec.toLong(doc, "_id"));
        c.setName(doc.getString("name"));
        c.setEmail(doc.getString("email"));
        c.setPhone(doc.getString("phone"));
        c.setSubject(doc.getString("subject"));
        c.setMessage(doc.getString("message"));
        c.setCreatedAt(MongoCodec.toLocalDateTime(doc, "createdAt"));
        return c;
    }

    private Document toDocument(ContactMessage c) {
        return new Document("_id", c.getId())
                .append("sqlId", c.getId())
                .append("name", c.getName())
                .append("email", c.getEmail())
                .append("phone", c.getPhone())
                .append("subject", c.getSubject())
                .append("message", c.getMessage())
                .append("createdAt", MongoCodec.formatDateTime(c.getCreatedAt()));
    }
}
