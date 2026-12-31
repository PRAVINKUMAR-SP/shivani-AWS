package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.model.Sorts;
import com.shivanitech.jobportal.model.SeoFeedbackRequest;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class SeoFeedbackRequestRepository {

    public static final String COLLECTION = "seo_feedback_requests";

    @Autowired
    private MongoDatabaseService mongoService;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public SeoFeedbackRequest save(SeoFeedbackRequest item) {
        if (item.getId() == null) {
            item.setId(mongoService.nextId(COLLECTION));
        }
        if (item.getCreatedAt() == null) {
            item.setCreatedAt(LocalDateTime.now());
        }
        item.setUpdatedAt(LocalDateTime.now());
        col().replaceOne(Filters.eq("_id", item.getId()), toDocument(item), new ReplaceOptions().upsert(true));
        return item;
    }

    public Optional<SeoFeedbackRequest> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        return Optional.ofNullable(fromDocument(doc));
    }

    public List<SeoFeedbackRequest> findAll() {
        List<SeoFeedbackRequest> list = new ArrayList<>();
        for (Document doc : col().find().sort(Sorts.descending("_id"))) {
            SeoFeedbackRequest item = fromDocument(doc);
            if (item != null) list.add(item);
        }
        return list;
    }

    public void deleteById(Long id) {
        if (id != null) {
            col().deleteOne(Filters.eq("_id", id));
        }
    }

    private SeoFeedbackRequest fromDocument(Document doc) {
        if (doc == null) return null;
        SeoFeedbackRequest f = new SeoFeedbackRequest();
        f.setId(MongoCodec.toLong(doc, "_id"));
        f.setRecipientName(doc.getString("recipientName"));
        f.setRecipientEmail(doc.getString("recipientEmail"));
        f.setRecipientType(doc.getString("recipientType"));
        f.setCompanyOrRole(doc.getString("companyOrRole"));
        f.setInteractionContext(doc.getString("interactionContext"));
        f.setStatus(doc.getString("status"));
        Object ratingObj = doc.get("ratingReceived");
        if (ratingObj instanceof Number num) {
            f.setRatingReceived(num.intValue());
        }
        f.setFeedbackSummary(doc.getString("feedbackSummary"));
        f.setDraftReply(doc.getString("draftReply"));
        f.setRequestSentAt(MongoCodec.toLocalDateTime(doc, "requestSentAt"));
        f.setCreatedAt(MongoCodec.toLocalDateTime(doc, "createdAt"));
        f.setUpdatedAt(MongoCodec.toLocalDateTime(doc, "updatedAt"));
        return f;
    }

    private Document toDocument(SeoFeedbackRequest f) {
        return new Document("_id", f.getId())
                .append("sqlId", f.getId())
                .append("recipientName", f.getRecipientName())
                .append("recipientEmail", f.getRecipientEmail())
                .append("recipientType", f.getRecipientType())
                .append("companyOrRole", f.getCompanyOrRole())
                .append("interactionContext", f.getInteractionContext())
                .append("status", f.getStatus())
                .append("ratingReceived", f.getRatingReceived())
                .append("feedbackSummary", f.getFeedbackSummary())
                .append("draftReply", f.getDraftReply())
                .append("requestSentAt", MongoCodec.formatDateTime(f.getRequestSentAt()))
                .append("createdAt", MongoCodec.formatDateTime(f.getCreatedAt()))
                .append("updatedAt", MongoCodec.formatDateTime(f.getUpdatedAt()));
    }
}
