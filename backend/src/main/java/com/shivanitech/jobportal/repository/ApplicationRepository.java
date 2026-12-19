package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.Projections;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.model.Sorts;
import com.shivanitech.jobportal.model.Application;
import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;

@Repository
public class ApplicationRepository {

    private static final String COLLECTION = "applied_jobs";

    @Autowired
    private MongoDatabaseService mongoService;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private UserRepository userRepository;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public Application save(Application app) {
        if (app.getId() == null) {
            app.setId(mongoService.nextId(COLLECTION));
        }
        if (app.getAppliedAt() == null) {
            app.setAppliedAt(LocalDateTime.now());
        }
        if (app.getStatus() == null) {
            app.setStatus("PENDING");
        }
        Document doc = toDocument(app);
        col().replaceOne(Filters.eq("_id", app.getId()), doc, new ReplaceOptions().upsert(true));
        return app;
    }

    public Optional<Application> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        if (doc == null) return Optional.empty();
        List<Application> hydrated = hydrateApplications(Collections.singletonList(doc));
        return hydrated.isEmpty() ? Optional.empty() : Optional.of(hydrated.get(0));
    }

    public List<Application> findAll() {
        return findWithFilter(null);
    }

    public List<Application> findBySeekerId(Long seekerId) {
        if (seekerId == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("seekerId", seekerId));
    }

    public List<Application> findByJobId(Long jobId) {
        if (jobId == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("jobId", jobId));
    }

    public boolean existsBySeekerIdAndJobId(Long seekerId, Long jobId) {
        if (seekerId == null || jobId == null) return false;
        return col().countDocuments(Filters.and(
                Filters.eq("seekerId", seekerId),
                Filters.eq("jobId", jobId)
        )) > 0;
    }

    public List<Application> findByJobEmployerId(Long employerId) {
        List<Long> jobIds = jobRepository.findIdsByEmployerId(employerId);
        if (jobIds.isEmpty()) return Collections.emptyList();
        return findWithFilter(Filters.in("jobId", jobIds));
    }

    public long count() {
        return col().countDocuments();
    }

    public long countByJobEmployerId(Long employerId) {
        List<Long> jobIds = jobRepository.findIdsByEmployerId(employerId);
        if (jobIds.isEmpty()) return 0L;
        return col().countDocuments(Filters.in("jobId", jobIds));
    }

    public long countByJobEmployerIdAndStatus(Long employerId, String status) {
        List<Long> jobIds = jobRepository.findIdsByEmployerId(employerId);
        if (jobIds.isEmpty() || status == null) return 0L;
        return col().countDocuments(Filters.and(
                Filters.in("jobId", jobIds),
                Filters.eq("status", status)
        ));
    }

    public void deleteAll(Iterable<Application> applications) {
        if (applications == null) return;
        List<Long> ids = new ArrayList<>();
        for (Application app : applications) {
            if (app != null && app.getId() != null) {
                ids.add(app.getId());
            }
        }
        if (!ids.isEmpty()) {
            col().deleteMany(Filters.in("_id", ids));
        }
    }

    public List<LocalDateTime> findAppliedDates() {
        List<LocalDateTime> dates = new ArrayList<>();
        for (Document doc : col().find().projection(Projections.include("appliedAt"))) {
            LocalDateTime dt = MongoCodec.toLocalDateTime(doc, "appliedAt");
            dates.add(dt != null ? dt : LocalDateTime.now());
        }
        return dates;
    }

    public Map<Long, long[]> getJobApplicationSummaries() {
        Map<Long, long[]> summary = new HashMap<>();
        for (Document doc : col().find().projection(Projections.include("jobId", "status"))) {
            Long jobId = MongoCodec.toLong(doc, "jobId");
            if (jobId == null) continue;
            long[] counts = summary.computeIfAbsent(jobId, k -> new long[2]);
            counts[0]++;
            String status = doc.getString("status");
            if ("ACCEPTED".equalsIgnoreCase(status)) {
                counts[1]++;
            }
        }
        return summary;
    }

    private List<Application> findWithFilter(Bson filter) {
        List<Document> docs = new ArrayList<>();
        var iterable = (filter == null ? col().find() : col().find(filter))
                .sort(Sorts.descending("_id"));
        for (Document doc : iterable) {
            docs.add(doc);
        }
        return hydrateApplications(docs);
    }

    private List<Application> hydrateApplications(List<Document> docs) {
        if (docs.isEmpty()) return Collections.emptyList();
        Set<Long> jobIds = new HashSet<>();
        Set<Long> seekerIds = new HashSet<>();
        for (Document doc : docs) {
            Long jobId = MongoCodec.toLong(doc, "jobId");
            Long seekerId = MongoCodec.toLong(doc, "seekerId");
            if (jobId != null) jobIds.add(jobId);
            if (seekerId != null) seekerIds.add(seekerId);
        }
        Map<Long, Job> jobs = jobRepository.findMapByIds(jobIds);
        Map<Long, User> seekers = userRepository.findMapByIds(seekerIds);

        List<Application> apps = new ArrayList<>(docs.size());
        for (Document doc : docs) {
            Application a = new Application();
            a.setId(MongoCodec.toLong(doc, "_id"));
            a.setStatus(doc.getString("status") != null ? doc.getString("status") : "PENDING");
            a.setAppliedAt(MongoCodec.toLocalDateTime(doc, "appliedAt"));
            Long jobId = MongoCodec.toLong(doc, "jobId");
            Long seekerId = MongoCodec.toLong(doc, "seekerId");
            if (jobId != null) a.setJob(jobs.get(jobId));
            if (seekerId != null) a.setSeeker(seekers.get(seekerId));
            apps.add(a);
        }
        return apps;
    }

    private Document toDocument(Application a) {
        Job job = a.getJob();
        User seeker = a.getSeeker();
        return new Document("_id", a.getId())
                .append("sqlId", a.getId())
                .append("jobId", job != null ? job.getId() : null)
                .append("jobTitle", job != null ? job.getTitle() : null)
                .append("company", job != null ? job.getCompany() : null)
                .append("seekerId", seeker != null ? seeker.getId() : null)
                .append("seekerEmail", seeker != null ? seeker.getEmail() : null)
                .append("seekerName", seeker != null ? seeker.getName() : null)
                .append("status", a.getStatus())
                .append("appliedAt", MongoCodec.formatDateTime(a.getAppliedAt()));
    }
}
