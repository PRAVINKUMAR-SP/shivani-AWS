package com.shivanitech.jobportal.controller;

import com.shivanitech.jobportal.service.FileStorageService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.concurrent.TimeUnit;

@RestController
@CrossOrigin(origins = "*")
public class UploadedFileController {

    @Autowired
    private FileStorageService fileStorageService;

    @GetMapping({"/uploads/{folder}/{filename:.+}", "/api/uploads/{folder}/{filename:.+}"})
    public ResponseEntity<byte[]> serveUploadedFile(
            @PathVariable String folder,
            @PathVariable String filename
    ) throws IOException {
        FileStorageService.StoredFile stored = fileStorageService.loadFile(folder, filename);
        if (stored == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok()
                .contentType(stored.getMediaType())
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + stored.getFilename() + "\"")
                .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                .body(stored.getBytes());
    }
}
