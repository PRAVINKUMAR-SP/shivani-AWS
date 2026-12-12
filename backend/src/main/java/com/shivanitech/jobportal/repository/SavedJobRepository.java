package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.SavedJob;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;

@Repository
public class SavedJobRepository {

    private static final String COLLECTION = "saved_jobs";

    @Autowired
    private MongoDatabaseService mongoService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public SavedJob save(SavedJob savedJob) {
        if (savedJob.getId() == null) {
            savedJob.setId(mongoService.nextId(COLLECTION));
        }
        if (savedJob.getSavedAt() == null) {
            savedJob.setSavedAt(LocalDateTime.now());
        }
        Document doc = toDocument(savedJob);
        col().replaceOne(Filters.eq("_id", savedJob.getId()), doc, new ReplaceOptions().upsert(true));
        return savedJob;
    }

    public Optional<SavedJob> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        if (doc == null) return Optional.empty();
        List<SavedJob> hydrated = hydrateSavedJobs(Collections.singletonList(doc));
        return hydrated.isEmpty() ? Optional.empty() : Optional.of(hydrated.get(0));
    }

    public List<SavedJob> findAll() {
        return findWithFilter(null);
    }

    public List<SavedJob> findBySeeker(User seeker) {
        if (seeker == null || seeker.getId() == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("seekerId", seeker.getId()));
    }

    public Optional<SavedJob> findBySeekerAndJob(User seeker, Job job) {
        if (seeker == null || seeker.getId() == null || job == null || job.getId() == null) {
            return Optional.empty();
        }
        List<SavedJob> found = findWithFilter(Filters.and(
                Filters.eq("seekerId", seeker.getId()),
                Filters.eq("jobId", job.getId())
        ));
        return found.isEmpty() ? Optional.empty() : Optional.of(found.get(0));
    }

    public List<SavedJob> findByJobId(Long jobId) {
        if (jobId == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("jobId", jobId));
    }

    public void delete(SavedJob savedJob) {
        if (savedJob != null && savedJob.getId() != null) {
            col().deleteOne(Filters.eq("_id", savedJob.getId()));
        }
    }

    public void deleteAll(Iterable<SavedJob> savedJobs) {
        if (savedJobs == null) return;
        List<Long> ids = new ArrayList<>();
        for (SavedJob s : savedJobs) {
            if (s != null && s.getId() != null) {
                ids.add(s.getId());
            }
        }
        if (!ids.isEmpty()) {
            col().deleteMany(Filters.in("_id", ids));
        }
    }

    private List<SavedJob> findWithFilter(Bson filter) {
        List<Document> docs = new ArrayList<>();
        var iterable = filter == null ? col().find() : col().find(filter);
        for (Document doc : iterable) {
            docs.add(doc);
        }
        return hydrateSavedJobs(docs);
    }

    private List<SavedJob> hydrateSavedJobs(List<Document> docs) {
        if (docs.isEmpty()) return Collections.emptyList();
        Set<Long> seekerIds = new HashSet<>();
        Set<Long> jobIds = new HashSet<>();
        for (Document doc : docs) {
            Long sid = MongoCodec.toLong(doc, "seekerId");
            Long jid = MongoCodec.toLong(doc, "jobId");
            if (sid != null) seekerIds.add(sid);
            if (jid != null) jobIds.add(jid);
        }
        Map<Long, User> seekers = userRepository.findMapByIds(seekerIds);
        Map<Long, Job> jobs = jobRepository.findMapByIds(jobIds);

        List<SavedJob> list = new ArrayList<>(docs.size());
        for (Document doc : docs) {
            SavedJob s = new SavedJob();
            s.setId(MongoCodec.toLong(doc, "_id"));
            s.setSavedAt(MongoCodec.toLocalDateTime(doc, "savedAt"));
            Long sid = MongoCodec.toLong(doc, "seekerId");
            Long jid = MongoCodec.toLong(doc, "jobId");
            if (sid != null) s.setSeeker(seekers.get(sid));
            if (jid != null) s.setJob(jobs.get(jid));
            list.add(s);
        }
        return list;
    }

    private Document toDocument(SavedJob s) {
        User seeker = s.getSeeker();
        Job job = s.getJob();
        return new Document("_id", s.getId())
                .append("sqlId", s.getId())
                .append("seekerId", seeker != null ? seeker.getId() : null)
                .append("seekerEmail", seeker != null ? seeker.getEmail() : null)
                .append("jobId", job != null ? job.getId() : null)
                .append("jobTitle", job != null ? job.getTitle() : null)
                .append("savedAt", MongoCodec.formatDateTime(s.getSavedAt()));
    }
}
