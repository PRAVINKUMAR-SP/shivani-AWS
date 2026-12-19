package com.shivanitech.jobportal.service;

import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.Filters;
import com.mongodb.client.model.ReplaceOptions;
import org.bson.Document;
import org.bson.types.Binary;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final String COLLECTION = "uploaded_files";
    private static final String RESUME_DIR = "uploads/resumes/";
    private static final String PROFILE_DIR = "uploads/profiles/";
    private static final Set<String> ALLOWED_FOLDERS = Set.of("resumes", "profiles");
    private static final Set<String> ALLOWED_IMAGE_EXTENSIONS =
            Set.of(".jpg", ".jpeg", ".png", ".webp", ".gif", ".heic", ".heif");
    private static final Set<String> ALLOWED_RESUME_EXTENSIONS =
            Set.of(".pdf", ".doc", ".docx");
    private static final long MAX_MONGO_BYTES = 12L * 1024 * 1024;

    @Autowired(required = false)
    private MongoDatabaseService mongoService;

    public static class StoredFile {
        private final byte[] bytes;
        private final MediaType mediaType;
        private final String filename;

        public StoredFile(byte[] bytes, MediaType mediaType, String filename) {
            this.bytes = bytes;
            this.mediaType = mediaType;
            this.filename = filename;
        }

        public byte[] getBytes() {
            return bytes;
        }

        public MediaType getMediaType() {
            return mediaType;
        }

        public String getFilename() {
            return filename;
        }
    }

    public String saveResume(MultipartFile file) throws IOException {
        return saveFile(file, "resumes", RESUME_DIR, "resume_", ALLOWED_RESUME_EXTENSIONS, ".pdf");
    }

    public String saveProfilePic(MultipartFile file) throws IOException {
        return saveFile(file, "profiles", PROFILE_DIR, "profile_", ALLOWED_IMAGE_EXTENSIONS, ".jpg");
    }

    private String saveFile(
            MultipartFile file,
            String folder,
            String directory,
            String prefix,
            Set<String> allowedExtensions,
            String defaultExtension
    ) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select a file to upload.");
        }

        String extension = extractSafeExtension(
                file.getOriginalFilename(),
                file.getContentType(),
                allowedExtensions,
                defaultExtension
        );
        byte[] bytes = file.getBytes();

        Path uploadPath = Paths.get(directory);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
        }

        String newFilename = prefix + UUID.randomUUID() + extension;
        Path filePath = uploadPath.resolve(newFilename);
        Files.write(filePath, bytes);

        persistToMongo(folder, newFilename, bytes, detectMediaType(newFilename, file.getContentType()));

        return "/" + directory + newFilename;
    }

    public StoredFile loadFile(String folder, String filename) throws IOException {
        if (folder == null || filename == null || !ALLOWED_FOLDERS.contains(folder)) {
            return null;
        }
        if (filename.contains("..") || filename.contains("/") || filename.contains("\\")) {
            return null;
        }

        Path path = Paths.get("uploads", folder, filename).normalize();
        if (Files.exists(path) && Files.isRegularFile(path)) {
            byte[] bytes = Files.readAllBytes(path);
            return new StoredFile(bytes, MediaType.parseMediaType(detectMediaType(filename, null)), filename);
        }

        if (mongoService != null && mongoService.isConfigured()) {
            String key = folder + "/" + filename;
            MongoCollection<Document> col = mongoService.getCollection(COLLECTION);
            Document doc = col.find(Filters.eq("_id", key)).first();
            if (doc != null) {
                Binary bin = doc.get("data", Binary.class);
                if (bin != null) {
                    byte[] bytes = bin.getData();
                    // Re-warm local cache cleanly
                    try {
                        Files.createDirectories(path.getParent());
                        Files.write(path, bytes);
                    } catch (IOException ignored) {
                    }
                    String ct = doc.getString("contentType");
                    return new StoredFile(
                            bytes,
                            MediaType.parseMediaType(detectMediaType(filename, ct)),
                            filename
                    );
                }
            }
        }

        return null;
    }

    private void persistToMongo(String folder, String filename, byte[] bytes, String contentType) {
        if (mongoService == null || !mongoService.isConfigured() || bytes.length > MAX_MONGO_BYTES) {
            return;
        }
        try {
            String key = folder + "/" + filename;
            Document doc = new Document("_id", key)
                    .append("folder", folder)
                    .append("filename", filename)
                    .append("contentType", contentType)
                    .append("size", bytes.length)
                    .append("data", new Binary(bytes))
                    .append("createdAt", LocalDateTime.now().toString());
            mongoService.getCollection(COLLECTION)
                    .replaceOne(Filters.eq("_id", key), doc, new ReplaceOptions().upsert(true));
        } catch (Exception e) {
            System.err.println("Warning: could not persist uploaded file to MongoDB: " + e.getMessage());
        }
    }

    private String extractSafeExtension(
            String originalFilename,
            String contentType,
            Set<String> allowedExtensions,
            String defaultExtension
    ) {
        if (originalFilename != null && originalFilename.contains(".")) {
            String ext = originalFilename.substring(originalFilename.lastIndexOf(".")).toLowerCase(Locale.ROOT);
            if (allowedExtensions.contains(ext)) {
                return ext;
            }
            if (contentType == null || contentType.isBlank()) {
                throw new IllegalArgumentException("Unsupported file format: " + ext);
            }
        }
        if (contentType != null) {
            String ct = contentType.trim().toLowerCase(Locale.ROOT);
            if (ct.contains("png") && allowedExtensions.contains(".png")) return ".png";
            if (ct.contains("webp") && allowedExtensions.contains(".webp")) return ".webp";
            if ((ct.contains("jpeg") || ct.contains("jpg")) && allowedExtensions.contains(".jpg")) return ".jpg";
            if (ct.contains("pdf") && allowedExtensions.contains(".pdf")) return ".pdf";
            if (ct.contains("wordprocessingml") && allowedExtensions.contains(".docx")) return ".docx";
            if (ct.contains("msword") && allowedExtensions.contains(".doc")) return ".doc";
        }
        return defaultExtension;
    }

    private String detectMediaType(String filename, String fallback) {
        String lower = filename != null ? filename.toLowerCase(Locale.ROOT) : "";
        if (lower.endsWith(".pdf")) return MediaType.APPLICATION_PDF_VALUE;
        if (lower.endsWith(".doc")) return "application/msword";
        if (lower.endsWith(".docx")) {
            return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        }
        if (lower.endsWith(".png")) return MediaType.IMAGE_PNG_VALUE;
        if (lower.endsWith(".webp")) return "image/webp";
        if (lower.endsWith(".gif")) return MediaType.IMAGE_GIF_VALUE;
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return MediaType.IMAGE_JPEG_VALUE;
        if (fallback != null && !fallback.isBlank()) return fallback;
        return MediaType.APPLICATION_OCTET_STREAM_VALUE;
    }
}
