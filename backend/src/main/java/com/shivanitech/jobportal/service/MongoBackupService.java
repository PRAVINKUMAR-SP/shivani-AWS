package com.shivanitech.jobportal.service;

import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import lombok.extern.slf4j.Slf4j;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

@Service
@Slf4j
public class MongoBackupService {

    @Autowired
    private MongoDatabaseService mongoDatabaseService;

    private final AtomicBoolean running = new AtomicBoolean(false);
    private volatile String lastBackupAt = null;
    private volatile String lastStatus = "PRIMARY_DB";
    private volatile String lastError = null;
    private volatile Map<String, Integer> lastCounts = new ConcurrentHashMap<>();

    public boolean isConfigured() {
        return mongoDatabaseService.isConfigured();
    }

    public Map<String, Object> getStatus() {
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("configured", isConfigured());
        status.put("database", mongoDatabaseService.getDatabaseName());
        status.put("mode", "MONGODB_PRIMARY");
        status.put("running", running.get());

        if (isConfigured()) {
            try {
                Map<String, Integer> liveCounts = mongoDatabaseService.getCollectionCounts();
                lastCounts = new ConcurrentHashMap<>(liveCounts);
                lastStatus = "CONNECTED";
                lastError = null;
            } catch (Exception e) {
                lastStatus = "ERROR";
                lastError = e.getMessage();
            }
        }

        status.put("lastBackupAt", lastBackupAt);
        status.put("lastStatus", lastStatus);
        status.put("lastCounts", lastCounts);
        status.put("lastError", lastError);
        return status;
    }

    public Map<String, Object> backupAllToMongo() {
        if (!isConfigured()) {
            throw new IllegalStateException("MONGODB_URI is not configured.");
        }
        if (!running.compareAndSet(false, true)) {
            throw new IllegalStateException("A MongoDB status verification is already running.");
        }

        String nowIso = Instant.now().toString();
        try {
            Map<String, Integer> counts = mongoDatabaseService.getCollectionCounts();
            int total = counts.values().stream().mapToInt(Integer::intValue).sum();

            Document meta = new Document("_id", "latest")
                    .append("database", mongoDatabaseService.getDatabaseName())
                    .append("mode", "MONGODB_PRIMARY")
                    .append("lastBackupAt", nowIso)
                    .append("totalDocuments", total)
                    .append("counts", new Document(counts));
            mongoDatabaseService.getCollection("backup_metadata").replaceOne(
                    Filters.eq("_id", "latest"),
                    meta,
                    new ReplaceOptions().upsert(true)
            );

            lastBackupAt = nowIso;
            lastStatus = "CONNECTED";
            lastError = null;
            lastCounts = new ConcurrentHashMap<>(counts);
            running.set(false);
            log.info("Verified MongoDB primary database '{}' ({} total records).", mongoDatabaseService.getDatabaseName(), total);
            return getStatus();
        } catch (Exception e) {
            lastBackupAt = nowIso;
            lastStatus = "FAILED";
            lastError = e.getMessage();
            log.error("MongoDB snapshot check failed: {}", e.getMessage());
            throw new RuntimeException("MongoDB snapshot check failed: " + e.getMessage(), e);
        } finally {
            running.set(false);
        }
    }
}
