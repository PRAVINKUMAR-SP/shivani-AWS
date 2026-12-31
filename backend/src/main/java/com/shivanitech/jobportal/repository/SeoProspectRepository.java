package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.model.Sorts;
import com.shivanitech.jobportal.model.SeoProspect;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Repository
public class SeoProspectRepository {

    public static final String COLLECTION = "seo_prospects";

    @Autowired
    private MongoDatabaseService mongoService;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public SeoProspect save(SeoProspect prospect) {
        if (prospect.getId() == null) {
            prospect.setId(mongoService.nextId(COLLECTION));
        }
        if (prospect.getCreatedAt() == null) {
            prospect.setCreatedAt(LocalDateTime.now());
        }
        prospect.setUpdatedAt(LocalDateTime.now());
        col().replaceOne(Filters.eq("_id", prospect.getId()), toDocument(prospect), new ReplaceOptions().upsert(true));
        return prospect;
    }

    public Optional<SeoProspect> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        return Optional.ofNullable(fromDocument(doc));
    }

    public List<SeoProspect> findAll() {
        List<SeoProspect> list = new ArrayList<>();
        for (Document doc : col().find().sort(Sorts.descending("_id"))) {
            SeoProspect item = fromDocument(doc);
            if (item != null) list.add(item);
        }
        return list;
    }

    public void deleteById(Long id) {
        if (id != null) {
            col().deleteOne(Filters.eq("_id", id));
        }
    }

    private SeoProspect fromDocument(Document doc) {
        if (doc == null) return null;
        SeoProspect p = new SeoProspect();
        p.setId(MongoCodec.toLong(doc, "_id"));
        p.setName(doc.getString("name"));
        p.setCategory(doc.getString("category"));
        p.setDomain(doc.getString("domain"));
        p.setWebsiteUrl(doc.getString("websiteUrl"));
        p.setContactName(doc.getString("contactName"));
        p.setContactEmail(doc.getString("contactEmail"));
        p.setTargetLandingPage(doc.getString("targetLandingPage"));
        p.setStatus(doc.getString("status"));
        p.setVerifiedBacklinkUrl(doc.getString("verifiedBacklinkUrl"));
        p.setReferringDomain(doc.getString("referringDomain"));
        p.setAnchorText(doc.getString("anchorText"));
        p.setLinkVerified(MongoCodec.toBoolean(doc, "linkVerified", Boolean.FALSE));
        p.setLastCheckedAt(MongoCodec.toLocalDateTime(doc, "lastCheckedAt"));
        String followStr = doc.getString("nextFollowUpDate");
        if (followStr != null && !followStr.isBlank()) {
            try {
                p.setNextFollowUpDate(LocalDate.parse(followStr.trim()));
            } catch (Exception ignored) {
            }
        }
        p.setNotes(doc.getString("notes"));
        p.setCreatedAt(MongoCodec.toLocalDateTime(doc, "createdAt"));
        p.setUpdatedAt(MongoCodec.toLocalDateTime(doc, "updatedAt"));
        return p;
    }

    private Document toDocument(SeoProspect p) {
        return new Document("_id", p.getId())
                .append("sqlId", p.getId())
                .append("name", p.getName())
                .append("category", p.getCategory())
                .append("domain", p.getDomain())
                .append("websiteUrl", p.getWebsiteUrl())
                .append("contactName", p.getContactName())
                .append("contactEmail", p.getContactEmail())
                .append("targetLandingPage", p.getTargetLandingPage())
                .append("status", p.getStatus())
                .append("verifiedBacklinkUrl", p.getVerifiedBacklinkUrl())
                .append("referringDomain", p.getReferringDomain())
                .append("anchorText", p.getAnchorText())
                .append("linkVerified", Boolean.TRUE.equals(p.getLinkVerified()))
                .append("lastCheckedAt", MongoCodec.formatDateTime(p.getLastCheckedAt()))
                .append("nextFollowUpDate", p.getNextFollowUpDate() != null ? p.getNextFollowUpDate().toString() : null)
                .append("notes", p.getNotes())
                .append("createdAt", MongoCodec.formatDateTime(p.getCreatedAt()))
                .append("updatedAt", MongoCodec.formatDateTime(p.getUpdatedAt()));
    }
}
