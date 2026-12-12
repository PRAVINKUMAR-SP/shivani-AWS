package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.model.Invite;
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
public class InviteRepository {

    private static final String COLLECTION = "invites";

    @Autowired
    private MongoDatabaseService mongoService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private JobRepository jobRepository;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public Invite save(Invite invite) {
        if (invite.getId() == null) {
            invite.setId(mongoService.nextId(COLLECTION));
        }
        if (invite.getCreatedAt() == null) {
            invite.setCreatedAt(LocalDateTime.now());
        }
        if (invite.getStatus() == null) {
            invite.setStatus("PENDING");
        }
        Document doc = toDocument(invite);
        col().replaceOne(Filters.eq("_id", invite.getId()), doc, new ReplaceOptions().upsert(true));
        return invite;
    }

    public Optional<Invite> findById(Long id) {
        if (id == null) return Optional.empty();
        Document doc = col().find(Filters.eq("_id", id)).first();
        if (doc == null) return Optional.empty();
        List<Invite> hydrated = hydrateInvites(Collections.singletonList(doc));
        return hydrated.isEmpty() ? Optional.empty() : Optional.of(hydrated.get(0));
    }

    public List<Invite> findAll() {
        return findWithFilter(null);
    }

    public List<Invite> findBySeeker(User seeker) {
        if (seeker == null || seeker.getId() == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("seekerId", seeker.getId()));
    }

    public List<Invite> findByEmployer(User employer) {
        if (employer == null || employer.getId() == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("employerId", employer.getId()));
    }

    public List<Invite> findByJobId(Long jobId) {
        if (jobId == null) return Collections.emptyList();
        return findWithFilter(Filters.eq("jobId", jobId));
    }

    public void deleteAll(Iterable<Invite> invites) {
        if (invites == null) return;
        List<Long> ids = new ArrayList<>();
        for (Invite inv : invites) {
            if (inv != null && inv.getId() != null) {
                ids.add(inv.getId());
            }
        }
        if (!ids.isEmpty()) {
            col().deleteMany(Filters.in("_id", ids));
        }
    }

    private List<Invite> findWithFilter(Bson filter) {
        List<Document> docs = new ArrayList<>();
        var iterable = filter == null ? col().find() : col().find(filter);
        for (Document doc : iterable) {
            docs.add(doc);
        }
        return hydrateInvites(docs);
    }

    private List<Invite> hydrateInvites(List<Document> docs) {
        if (docs.isEmpty()) return Collections.emptyList();
        Set<Long> userIds = new HashSet<>();
        Set<Long> jobIds = new HashSet<>();
        for (Document doc : docs) {
            Long empId = MongoCodec.toLong(doc, "employerId");
            Long sid = MongoCodec.toLong(doc, "seekerId");
            Long jid = MongoCodec.toLong(doc, "jobId");
            if (empId != null) userIds.add(empId);
            if (sid != null) userIds.add(sid);
            if (jid != null) jobIds.add(jid);
        }
        Map<Long, User> users = userRepository.findMapByIds(userIds);
        Map<Long, Job> jobs = jobRepository.findMapByIds(jobIds);

        List<Invite> list = new ArrayList<>(docs.size());
        for (Document doc : docs) {
            Invite inv = new Invite();
            inv.setId(MongoCodec.toLong(doc, "_id"));
            inv.setMessage(doc.getString("message"));
            inv.setStatus(doc.getString("status") != null ? doc.getString("status") : "PENDING");
            inv.setCreatedAt(MongoCodec.toLocalDateTime(doc, "createdAt"));
            Long empId = MongoCodec.toLong(doc, "employerId");
            Long sid = MongoCodec.toLong(doc, "seekerId");
            Long jid = MongoCodec.toLong(doc, "jobId");
            if (empId != null) inv.setEmployer(users.get(empId));
            if (sid != null) inv.setSeeker(users.get(sid));
            if (jid != null) inv.setJob(jobs.get(jid));
            list.add(inv);
        }
        return list;
    }

    private Document toDocument(Invite i) {
        User emp = i.getEmployer();
        User seeker = i.getSeeker();
        Job job = i.getJob();
        return new Document("_id", i.getId())
                .append("sqlId", i.getId())
                .append("employerId", emp != null ? emp.getId() : null)
                .append("employerEmail", emp != null ? emp.getEmail() : null)
                .append("seekerId", seeker != null ? seeker.getId() : null)
                .append("seekerEmail", seeker != null ? seeker.getEmail() : null)
                .append("jobId", job != null ? job.getId() : null)
                .append("jobTitle", job != null ? job.getTitle() : null)
                .append("message", i.getMessage())
                .append("status", i.getStatus())
                .append("createdAt", MongoCodec.formatDateTime(i.getCreatedAt()));
    }
}
