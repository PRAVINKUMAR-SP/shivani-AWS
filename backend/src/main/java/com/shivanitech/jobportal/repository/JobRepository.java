package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.Projections;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.model.Sorts;
import com.mongodb.client.model.Updates;
import com.shivanitech.jobportal.model.Job;
import com.shivanitech.jobportal.model.User;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Repository
public class JobRepository {

    private static final String COLLECTION = "jobs";

    @Autowired
    private MongoDatabaseService mongoService;

    @Autowired
    private UserRepository userRepository;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public Job save(Job job) {
        if (job.getId() == null) {
            job.setId(mongoService.nextId(COLLECTION));
        }
        if (job.getPostedAt() == null) {
            job.setPostedAt(LocalDateTime.now());
        }
        if (job.getExpiresAt() == null) {
            job.setExpiresAt(job.getPostedAt().plusDays(45));
        }
        if (job.getActive() == null) {
            job.setActive(Boolean.TRUE);
        }
        Document doc = toDocument(job);
        col().replaceOne(Filters.eq("_id", job.getId()), doc, new ReplaceOptions().upsert(true));
        return job;
    }

    public Optional<Job> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        if (doc == null) return Optional.empty();
        List<Job> hydrated = hydrateJobs(Collections.singletonList(doc));
        return hydrated.isEmpty() ? Optional.empty() : Optional.of(hydrated.get(0));
    }

    public boolean existsById(Long id) {
        return id != null && col().countDocuments(Filters.eq("_id", id)) > 0;
    }

    public List<Job> findAll() {
        return findWithFilter(null);
    }

    public List<Job> findActiveJobs() {
        return findAll().stream()
                .filter(Job::publishedActive)
                .collect(Collectors.toList());
    }

    public int deactivateExpiredJobs() {
        if (!mongoService.isConfigured()) {
            return 0;
        }
        LocalDateTime now = LocalDateTime.now();
        int updatedCount = 0;
        for (Document doc : col().find()) {
            Boolean isActive = MongoCodec.toBoolean(doc, "active", Boolean.TRUE);
            LocalDateTime expiresAt = MongoCodec.toLocalDateTime(doc, "expiresAt");
            if (!Boolean.FALSE.equals(isActive) && expiresAt != null && !expiresAt.isAfter(now)) {
                Long id = MongoCodec.toLong(doc, "_id");
                if (id != null) {
                    col().updateOne(Filters.eq("_id", id), Updates.set("active", false));
                    updatedCount++;
                }
            }
        }
        return updatedCount;
    }

    public Map<Long, Job> findMapByIds(Collection<Long> ids) {
        if (ids == null || ids.isEmpty()) return Collections.emptyMap();
        Set<Long> uniqueIds = ids.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        if (uniqueIds.isEmpty()) return Collections.emptyMap();
        List<Job> found = findWithFilter(Filters.in("_id", uniqueIds));
        return found.stream().collect(Collectors.toMap(Job::getId, Function.identity(), (a, b) -> a));
    }

    public List<Job> findByEmployerId(Long employerId) {
        if (employerId == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("employerId", employerId));
    }

    public List<Long> findIdsByEmployerId(Long employerId) {
        if (employerId == null) return Collections.emptyList();
        List<Long> ids = new ArrayList<>();
        for (Document doc : col().find(Filters.eq("employerId", employerId)).projection(Projections.include("_id"))) {
            Long id = MongoCodec.toLong(doc, "_id");
            if (id != null) ids.add(id);
        }
        return ids;
    }

    public long count() {
        return col().countDocuments();
    }

    public long countByEmployerId(Long employerId) {
        if (employerId == null) return 0L;
        return col().countDocuments(Filters.eq("employerId", employerId));
    }

    public void delete(Job job) {
        if (job != null && job.getId() != null) {
            deleteById(job.getId());
        }
    }

    public void deleteById(Long id) {
        if (id != null) {
            col().deleteOne(Filters.eq("_id", id));
        }
    }

    public List<LocalDateTime> findPostedDates() {
        List<LocalDateTime> dates = new ArrayList<>();
        for (Document doc : col().find().projection(Projections.include("postedAt"))) {
            LocalDateTime dt = MongoCodec.toLocalDateTime(doc, "postedAt");
            dates.add(dt != null ? dt : LocalDateTime.now());
        }
        return dates;
    }

    private List<Job> findWithFilter(Bson filter) {
        List<Document> docs = new ArrayList<>();
        var iterable = (filter == null ? col().find() : col().find(filter))
                .sort(Sorts.descending("_id"));
        for (Document doc : iterable) {
            docs.add(doc);
        }
        return hydrateJobs(docs);
    }

    private List<Job> hydrateJobs(List<Document> docs) {
        if (docs.isEmpty()) return Collections.emptyList();
        Set<Long> employerIds = new HashSet<>();
        for (Document doc : docs) {
            Long empId = MongoCodec.toLong(doc, "employerId");
            if (empId != null) employerIds.add(empId);
        }
        Map<Long, User> employers = userRepository.findMapByIds(employerIds);

        List<Job> jobs = new ArrayList<>(docs.size());
        for (Document doc : docs) {
            Job j = new Job();
            j.setId(MongoCodec.toLong(doc, "_id"));
            j.setTitle(doc.getString("title"));
            j.setCompany(doc.getString("company"));
            j.setLocation(doc.getString("location"));
            j.setSalary(doc.getString("salary"));
            j.setType(doc.getString("type"));
            j.setDescription(doc.getString("description"));
            j.setTags(MongoCodec.toStringList(doc, "tags"));
            j.setPostedAt(MongoCodec.toLocalDateTime(doc, "postedAt"));
            j.setExpiresAt(MongoCodec.toLocalDateTime(doc, "expiresAt"));
            j.setActive(MongoCodec.toBoolean(doc, "active", Boolean.TRUE));
            Long empId = MongoCodec.toLong(doc, "employerId");
            if (empId != null) {
                j.setEmployer(employers.get(empId));
            }
            jobs.add(j);
        }
        return jobs;
    }

    private Document toDocument(Job j) {
        User emp = j.getEmployer();
        List<String> tagsCopy = j.getTags() != null ? new ArrayList<>(j.getTags()) : Collections.emptyList();
        return new Document("_id", j.getId())
                .append("sqlId", j.getId())
                .append("title", j.getTitle())
                .append("company", j.getCompany())
                .append("location", j.getLocation())
                .append("salary", j.getSalary())
                .append("type", j.getType())
                .append("description", j.getDescription())
                .append("tags", tagsCopy)
                .append("employerId", emp != null ? emp.getId() : null)
                .append("employerEmail", emp != null ? emp.getEmail() : null)
                .append("employerName", emp != null ? emp.getName() : null)
                .append("postedAt", MongoCodec.formatDateTime(j.getPostedAt()))
                .append("expiresAt", MongoCodec.formatDateTime(j.getExpiresAt()))
                .append("active", j.getActive() != null ? j.getActive() : Boolean.TRUE);
    }
}
