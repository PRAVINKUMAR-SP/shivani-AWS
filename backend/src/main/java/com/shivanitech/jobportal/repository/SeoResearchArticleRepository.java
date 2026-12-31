package com.shivanitech.jobportal.repository;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import com.mongodb.client.model.Sorts;
import com.shivanitech.jobportal.model.SeoResearchArticle;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.*;

@Repository
public class SeoResearchArticleRepository {

    public static final String COLLECTION = "seo_research_articles";

    @Autowired
    private MongoDatabaseService mongoService;

    private MongoCollection<Document> col() {
        return mongoService.getCollection(COLLECTION);
    }

    public SeoResearchArticle save(SeoResearchArticle article) {
        if (article.getId() == null) {
            article.setId(mongoService.nextId(COLLECTION));
        }
        article.setUpdatedAt(LocalDateTime.now());
        col().replaceOne(Filters.eq("_id", article.getId()), toDocument(article), new ReplaceOptions().upsert(true));
        return article;
    }

    public Optional<SeoResearchArticle> findBySlug(String slug) {
        if (slug == null || slug.isBlank() || !mongoService.isConfigured()) {
            return Optional.empty();
        }
        Document doc = col().find(Filters.eq("slug", slug.trim())).first();
        return Optional.ofNullable(fromDocument(doc));
    }

    public List<SeoResearchArticle> findAll() {
        if (!mongoService.isConfigured()) {
            return Collections.emptyList();
        }
        List<SeoResearchArticle> list = new ArrayList<>();
        for (Document doc : col().find().sort(Sorts.ascending("_id"))) {
            SeoResearchArticle item = fromDocument(doc);
            if (item != null) list.add(item);
        }
        return list;
    }

    public List<SeoResearchArticle> findPublished() {
        if (!mongoService.isConfigured()) {
            return Collections.emptyList();
        }
        List<SeoResearchArticle> list = new ArrayList<>();
        for (Document doc : col().find(Filters.eq("status", "PUBLISHED")).sort(Sorts.ascending("_id"))) {
            SeoResearchArticle item = fromDocument(doc);
            if (item != null) list.add(item);
        }
        return list;
    }

    @SuppressWarnings("unchecked")
    private SeoResearchArticle fromDocument(Document doc) {
        if (doc == null) return null;
        SeoResearchArticle a = new SeoResearchArticle();
        a.setId(MongoCodec.toLong(doc, "_id"));
        a.setSlug(doc.getString("slug"));
        a.setCategory(doc.getString("category"));
        a.setTitle(doc.getString("title"));
        a.setDescription(doc.getString("description"));
        a.setKeywords(doc.getString("keywords"));
        a.setH1(doc.getString("h1"));
        a.setSummary(doc.getString("summary"));
        a.setReadTime(doc.getString("readTime"));
        a.setMethodology(doc.getString("methodology"));
        a.setDataSources(MongoCodec.toStringList(doc, "dataSources"));
        a.setStatus(doc.getString("status"));
        a.setAuthorName(doc.getString("authorName"));
        a.setReviewerName(doc.getString("reviewerName"));
        a.setReviewNotes(doc.getString("reviewNotes"));
        a.setUseLivePlatformData(MongoCodec.toBoolean(doc, "useLivePlatformData", Boolean.FALSE));
        a.setPublishedAt(MongoCodec.toLocalDateTime(doc, "publishedAt"));
        a.setUpdatedAt(MongoCodec.toLocalDateTime(doc, "updatedAt"));

        Object rawSections = doc.get("sections");
        if (rawSections instanceof List<?> secList) {
            List<Map<String, Object>> parsed = new ArrayList<>();
            for (Object item : secList) {
                if (item instanceof Document d) {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("heading", d.getString("heading"));
                    m.put("points", MongoCodec.toStringList(d, "points"));
                    parsed.add(m);
                } else if (item instanceof Map<?, ?> map) {
                    parsed.add((Map<String, Object>) map);
                }
            }
            a.setSections(parsed);
        }

        a.setFaqs(parseStringMapList(doc.get("faqs")));
        a.setRelatedLinks(parseStringMapList(doc.get("relatedLinks")));
        return a;
    }

    private List<Map<String, String>> parseStringMapList(Object raw) {
        List<Map<String, String>> out = new ArrayList<>();
        if (raw instanceof List<?> list) {
            for (Object obj : list) {
                if (obj instanceof Map<?, ?> map) {
                    Map<String, String> entry = new LinkedHashMap<>();
                    for (Map.Entry<?, ?> e : map.entrySet()) {
                        if (e.getKey() != null && e.getValue() != null) {
                            entry.put(e.getKey().toString(), e.getValue().toString());
                        }
                    }
                    out.add(entry);
                }
            }
        }
        return out;
    }

    private Document toDocument(SeoResearchArticle a) {
        List<Document> sectionDocs = new ArrayList<>();
        if (a.getSections() != null) {
            for (Map<String, Object> s : a.getSections()) {
                Document sd = new Document();
                sd.put("heading", s.get("heading"));
                Object pts = s.get("points");
                sd.put("points", pts instanceof List<?> l ? l : Collections.emptyList());
                sectionDocs.add(sd);
            }
        }
        return new Document("_id", a.getId())
                .append("sqlId", a.getId())
                .append("slug", a.getSlug())
                .append("category", a.getCategory())
                .append("title", a.getTitle())
                .append("description", a.getDescription())
                .append("keywords", a.getKeywords())
                .append("h1", a.getH1())
                .append("summary", a.getSummary())
                .append("readTime", a.getReadTime())
                .append("methodology", a.getMethodology())
                .append("dataSources", a.getDataSources() != null ? a.getDataSources() : Collections.emptyList())
                .append("sections", sectionDocs)
                .append("faqs", toDocList(a.getFaqs()))
                .append("relatedLinks", toDocList(a.getRelatedLinks()))
                .append("status", a.getStatus())
                .append("authorName", a.getAuthorName())
                .append("reviewerName", a.getReviewerName())
                .append("reviewNotes", a.getReviewNotes())
                .append("useLivePlatformData", Boolean.TRUE.equals(a.getUseLivePlatformData()))
                .append("publishedAt", MongoCodec.formatDateTime(a.getPublishedAt()))
                .append("updatedAt", MongoCodec.formatDateTime(a.getUpdatedAt()));
    }

    private List<Document> toDocList(List<Map<String, String>> items) {
        List<Document> docs = new ArrayList<>();
        if (items != null) {
            for (Map<String, String> item : items) {
                Document d = new Document();
                d.putAll(item);
                docs.add(d);
            }
        }
        return docs;
    }
}
