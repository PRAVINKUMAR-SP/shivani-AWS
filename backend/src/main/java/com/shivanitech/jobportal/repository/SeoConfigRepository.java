package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.model.SeoConfig;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

@Repository
public class SeoConfigRepository {

    public static final String COLLECTION = "seo_config";
    private static final Long CONFIG_ID = 1L;

    @Autowired
    private MongoDatabaseService mongoService;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public SeoConfig getOrDefault() {
        if (!mongoService.isConfigured()) {
            return new SeoConfig();
        }
        try {
            Document doc = col().find(Filters.eq("_id", CONFIG_ID)).first();
            if (doc == null) {
                return new SeoConfig();
            }
            SeoConfig cfg = new SeoConfig();
            cfg.setId(CONFIG_ID);
            cfg.setBusinessName(nonBlank(doc.getString("businessName"), "Shivani Technologies"));
            cfg.setVerifiedLocation(nonBlank(doc.getString("verifiedLocation"), "Villivakkam, Chennai - 600049"));
            cfg.setGoogleBusinessProfileUrl(nonNull(doc.getString("googleBusinessProfileUrl")));
            cfg.setGoogleReviewUrl(nonNull(doc.getString("googleReviewUrl")));
            cfg.setUpdatedAt(MongoCodec.toLocalDateTime(doc, "updatedAt"));
            return cfg;
        } catch (Exception e) {
            return new SeoConfig();
        }
    }

    public SeoConfig save(SeoConfig cfg) {
        cfg.setId(CONFIG_ID);
        cfg.setUpdatedAt(LocalDateTime.now());
        Document doc = new Document("_id", CONFIG_ID)
                .append("businessName", cfg.getBusinessName())
                .append("verifiedLocation", cfg.getVerifiedLocation())
                .append("googleBusinessProfileUrl", cfg.getGoogleBusinessProfileUrl())
                .append("googleReviewUrl", cfg.getGoogleReviewUrl())
                .append("updatedAt", MongoCodec.formatDateTime(cfg.getUpdatedAt()));
        col().replaceOne(Filters.eq("_id", CONFIG_ID), doc, new ReplaceOptions().upsert(true));
        return cfg;
    }

    private String nonNull(String val) {
        return val != null ? val : "";
    }

    private String nonBlank(String val, String fallback) {
        return val != null && !val.isBlank() ? val : fallback;
    }
}
