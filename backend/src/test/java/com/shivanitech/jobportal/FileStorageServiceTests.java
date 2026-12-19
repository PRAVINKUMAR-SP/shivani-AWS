package com.shivanitech.jobportal;

import com.mongodb.client.FindIterable;
import com.mongodb.client.MongoCollection;
import com.mongodb.client.model.ReplaceOptions;
import com.shivanitech.jobportal.controller.UploadedFileController;
import com.shivanitech.jobportal.service.FileStorageService;
import com.shivanitech.jobportal.service.MongoDatabaseService;
import org.bson.Document;
import org.bson.conversions.Bson;
import org.bson.types.Binary;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class FileStorageServiceTests {

    @Mock
    MongoDatabaseService mongoService;

    @InjectMocks
    FileStorageService fileStorageService;

    @Mock
    FileStorageService mockedStorageService;

    @InjectMocks
    UploadedFileController uploadedFileController;

    @Test
    @SuppressWarnings("unchecked")
    void savesResumeToDiskAndMongoAndLoadsFromMongoWhenDiskMissing() throws Exception {
        MongoCollection<Document> collection = mock(MongoCollection.class);
        FindIterable<Document> findIterable = mock(FindIterable.class);

        when(mongoService.isConfigured()).thenReturn(true);
        when(mongoService.getCollection("uploaded_files")).thenReturn(collection);

        byte[] pdfBytes = "%PDF-1.4\nhello".getBytes(StandardCharsets.UTF_8);
        MockMultipartFile file = new MockMultipartFile(
                "file",
                "resume.pdf",
                MediaType.APPLICATION_PDF_VALUE,
                pdfBytes
        );

        String url = fileStorageService.saveResume(file);
        assertTrue(url.startsWith("/uploads/resumes/resume_"));
        assertTrue(url.endsWith(".pdf"));

        String filename = url.substring("/uploads/resumes/".length());
        Path diskPath = Paths.get("uploads", "resumes", filename);

        try {
            assertTrue(Files.exists(diskPath));

            ArgumentCaptor<Document> docCaptor = ArgumentCaptor.forClass(Document.class);
            verify(collection).replaceOne(any(Bson.class), docCaptor.capture(), any(ReplaceOptions.class));
            Document persisted = docCaptor.getValue();
            assertEquals("resumes/" + filename, persisted.getString("_id"));
            assertEquals(MediaType.APPLICATION_PDF_VALUE, persisted.getString("contentType"));

            // Simulate ephemeral container restart: remove disk file and load via Mongo fallback
            Files.deleteIfExists(diskPath);
            assertFalse(Files.exists(diskPath));

            when(collection.find(any(Bson.class))).thenReturn(findIterable);
            when(findIterable.first()).thenReturn(persisted);

            FileStorageService.StoredFile loaded = fileStorageService.loadFile("resumes", filename);
            assertNotNull(loaded);
            assertArrayEquals(pdfBytes, loaded.getBytes());
            assertEquals(MediaType.APPLICATION_PDF, loaded.getMediaType());
            assertTrue(Files.exists(diskPath), "Mongo fallback should re-warm local disk file");
        } finally {
            Files.deleteIfExists(diskPath);
        }
    }

    @Test
    @SuppressWarnings("unchecked")
    void infersImageExtensionFromMimeTypeAndRejectsTraversal() throws Exception {
        MongoCollection<Document> collection = mock(MongoCollection.class);
        when(mongoService.isConfigured()).thenReturn(true);
        when(mongoService.getCollection("uploaded_files")).thenReturn(collection);

        byte[] pngBytes = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47};
        MockMultipartFile photo = new MockMultipartFile(
                "file",
                "camera_image",
                MediaType.IMAGE_PNG_VALUE,
                pngBytes
        );

        String url = fileStorageService.saveProfilePic(photo);
        assertTrue(url.startsWith("/uploads/profiles/profile_"));
        assertTrue(url.endsWith(".png"));

        Path diskPath = Paths.get(url.substring(1));
        Files.deleteIfExists(diskPath);

        assertNull(fileStorageService.loadFile("secrets", "test.txt"));
        assertNull(fileStorageService.loadFile("resumes", "../secret.pdf"));
    }

    @Test
    void uploadedFileControllerServesStoredFileOrReturns404() throws Exception {
        byte[] content = new byte[]{1, 2, 3, 4};
        when(mockedStorageService.loadFile("profiles", "pic.jpg"))
                .thenReturn(new FileStorageService.StoredFile(content, MediaType.IMAGE_JPEG, "pic.jpg"));
        when(mockedStorageService.loadFile("profiles", "missing.jpg"))
                .thenReturn(null);

        ResponseEntity<byte[]> okResponse = uploadedFileController.serveUploadedFile("profiles", "pic.jpg");
        assertEquals(HttpStatus.OK, okResponse.getStatusCode());
        assertEquals(MediaType.IMAGE_JPEG, okResponse.getHeaders().getContentType());
        assertArrayEquals(content, okResponse.getBody());

        ResponseEntity<byte[]> notFoundResponse = uploadedFileController.serveUploadedFile("profiles", "missing.jpg");
        assertEquals(HttpStatus.NOT_FOUND, notFoundResponse.getStatusCode());
    }
}
