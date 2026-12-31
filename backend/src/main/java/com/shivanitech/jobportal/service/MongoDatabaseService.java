package com.shivanitech.jobportal.service;

import com.mongodb.ConnectionString;
import com.mongodb.MongoClientSettings;
import com.mongodb.client.MongoClient;
import com.mongodb.client.MongoClients;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.MongoDatabase;
import com.mongodb.client.model.FindOneAndUpdateOptions;
import com.mongodb.client.model.IndexOptions;
import com.mongodb.client.model.Indexes;
import com.mongodb.client.model.ReturnDocument;
import com.mongodb.client.model.Sorts;
import com.mongodb.client.model.UpdateOptions;
import com.mongodb.client.model.Updates;
import jakarta.annotation.PreDestroy;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;

import static com.mongodb.client.model.Filters.eq;

@Service
@Slf4j
public class MongoDatabaseService {

    public static final List<String> CORE_COLLECTIONS = List.of(
            "User",
            "jobs",
            "applied_jobs",
            "test-result",
            "saved_jobs",
            "notifications",
            "contact_messages",
            "admin_mails",
            "invites",
            "seo_prospects",
            "seo_feedback_requests",
            "seo_config",
            "seo_research_articles"
    );

    @Value("${mongodb.uri:${MONGODB_URI:${backup.mongodb.uri:}}}")
    private String mongoUri;

    @Value("${mongodb.database:${MONGODB_DATABASE:${backup.mongodb.database:Shivani-db}}}")
    private String databaseName;

    private volatile MongoClient sharedClient;
    private final ConcurrentHashMap<String, Boolean> initializedCounters = new ConcurrentHashMap<>();

    public boolean isConfigured() {
        return mongoUri != null && !mongoUri.trim().isEmpty();
    }

    public String getDatabaseName() {
        return databaseName;
    }

    public MongoDatabase getDatabase() {
        if (!isConfigured()) {
            throw new IllegalStateException(
                    "MONGODB_URI is not configured. Set the MONGODB_URI environment variable to connect to MongoDB Atlas (Shivani-db)."
            );
        }
        return getOrCreateClient().getDatabase(databaseName);
    }

    public MongoCollection<Document> getCollection(String collectionName) {
        return getDatabase().getCollection(collectionName);
    }

    public boolean ping() {
        if (!isConfigured()) {
            return false;
        }
        try {
            Document result = getDatabase().runCommand(new Document("ping", 1));
            Object ok = result.get("ok");
            return ok instanceof Number && ((Number) ok).doubleValue() == 1.0;
        } catch (Exception e) {
            log.warn("MongoDB ping failed: {}", e.getMessage());
            return false;
        }
    }

    public Long nextId(String collectionName) {
        MongoDatabase db = getDatabase();
        MongoCollection<Document> counters = db.getCollection("counters");

        initializedCounters.computeIfAbsent(collectionName, col -> {
            long maxExistingId = 0L;
            Document maxDoc = db.getCollection(col)
                    .find()
                    .sort(Sorts.descending("_id"))
                    .limit(1)
                    .first();
            if (maxDoc != null && maxDoc.get("_id") instanceof Number num) {
                maxExistingId = num.longValue();
            }
            counters.updateOne(
                    eq("_id", col),
                    Updates.max("seq", maxExistingId),
                    new UpdateOptions().upsert(true)
            );
            return Boolean.TRUE;
        });

        Document updated = counters.findOneAndUpdate(
                eq("_id", collectionName),
                Updates.inc("seq", 1L),
                new FindOneAndUpdateOptions()
                        .upsert(true)
                        .returnDocument(ReturnDocument.AFTER)
        );
        if (updated == null || !(updated.get("seq") instanceof Number seqNum)) {
            throw new IllegalStateException("Failed to generate sequence id for collection " + collectionName);
        }
        return seqNum.longValue();
    }

    public Map<String, Integer> getCollectionCounts() {
        MongoDatabase db = getDatabase();
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String name : CORE_COLLECTIONS) {
            counts.put(name, (int) db.getCollection(name).countDocuments());
        }
        return counts;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void ensureIndexesOnStartup() {
        if (!isConfigured()) {
            log.warn("MONGODB_URI is not set. Database queries will fail until MONGODB_URI is provided.");
            return;
        }
        try {
            MongoDatabase db = getDatabase();
            createIndexSafe(db, "User", Indexes.ascending("email"), new IndexOptions().name("idx_user_email"));
            createIndexSafe(db, "User", Indexes.ascending("role"), new IndexOptions().name("idx_user_role"));
            createIndexSafe(db, "jobs", Indexes.ascending("employerId"), new IndexOptions().name("idx_jobs_employer"));
            createIndexSafe(db, "applied_jobs", Indexes.ascending("seekerId"), new IndexOptions().name("idx_apps_seeker"));
            createIndexSafe(db, "applied_jobs", Indexes.ascending("jobId"), new IndexOptions().name("idx_apps_job"));
            createIndexSafe(db, "applied_jobs", Indexes.compoundIndex(Indexes.ascending("seekerId"), Indexes.ascending("jobId")), new IndexOptions().name("idx_apps_seeker_job"));
            createIndexSafe(db, "test-result", Indexes.ascending("userId"), new IndexOptions().name("idx_test_user"));
            createIndexSafe(db, "saved_jobs", Indexes.ascending("seekerId"), new IndexOptions().name("idx_saved_seeker"));
            createIndexSafe(db, "saved_jobs", Indexes.ascending("jobId"), new IndexOptions().name("idx_saved_job"));
            createIndexSafe(db, "saved_jobs", Indexes.compoundIndex(Indexes.ascending("seekerId"), Indexes.ascending("jobId")), new IndexOptions().name("idx_saved_seeker_job"));
            createIndexSafe(db, "notifications", Indexes.ascending("userId"), new IndexOptions().name("idx_notif_user"));
            createIndexSafe(db, "notifications", Indexes.compoundIndex(Indexes.ascending("userId"), Indexes.descending("createdAt")), new IndexOptions().name("idx_notif_user_created"));
            createIndexSafe(db, "invites", Indexes.ascending("seekerId"), new IndexOptions().name("idx_invites_seeker"));
            createIndexSafe(db, "invites", Indexes.ascending("employerId"), new IndexOptions().name("idx_invites_employer"));
            createIndexSafe(db, "invites", Indexes.ascending("jobId"), new IndexOptions().name("idx_invites_job"));
            createIndexSafe(db, "seo_prospects", Indexes.ascending("status"), new IndexOptions().name("idx_seo_prospects_status"));
            createIndexSafe(db, "seo_prospects", Indexes.ascending("domain"), new IndexOptions().name("idx_seo_prospects_domain"));
            createIndexSafe(db, "seo_feedback_requests", Indexes.ascending("status"), new IndexOptions().name("idx_seo_feedback_status"));
            createIndexSafe(db, "seo_research_articles", Indexes.ascending("slug"), new IndexOptions().name("idx_seo_articles_slug").unique(true));
            createIndexSafe(db, "seo_research_articles", Indexes.ascending("status"), new IndexOptions().name("idx_seo_articles_status"));
            log.info("Connected to MongoDB database '{}' and verified indexes.", databaseName);
        } catch (Exception e) {
            log.warn("MongoDB startup index initialization skipped/failed: {}", e.getMessage());
        }
    }

    private void createIndexSafe(MongoDatabase db, String collection, Bson keys, IndexOptions options) {
        try {
            db.getCollection(collection).createIndex(keys, options);
        } catch (Exception e) {
            log.debug("Index creation skipped on {}.{}: {}", collection, options.getName(), e.getMessage());
        }
    }

    private MongoClient getOrCreateClient() {
        MongoClient client = sharedClient;
        if (client == null) {
            synchronized (this) {
                client = sharedClient;
                if (client == null) {
                    MongoClientSettings settings = MongoClientSettings.builder()
                            .applyConnectionString(new ConnectionString(mongoUri.trim()))
                            .applyToSocketSettings(b -> b.connectTimeout(10, TimeUnit.SECONDS).readTimeout(20, TimeUnit.SECONDS))
                            .applyToClusterSettings(b -> b.serverSelectionTimeout(10, TimeUnit.SECONDS))
                            .build();
                    client = MongoClients.create(settings);
                    sharedClient = client;
                }
            }
        }
        return client;
    }

    @PreDestroy
    public void closeClient() {
        MongoClient client = sharedClient;
        sharedClient = null;
        if (client != null) {
            try {
                client.close();
            } catch (Exception ignored) {
            }
        }
    }
}
