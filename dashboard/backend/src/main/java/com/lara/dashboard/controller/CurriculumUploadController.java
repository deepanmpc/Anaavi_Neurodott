package com.lara.dashboard.controller;

import com.lara.dashboard.entity.Child;
import com.lara.dashboard.entity.ChildCurriculumAssignment;
import com.lara.dashboard.entity.CurriculumTopic;
import com.lara.dashboard.enums.CurriculumAssignmentStatus;
import com.lara.dashboard.repository.ChildCurriculumAssignmentRepository;
import com.lara.dashboard.repository.ChildRepository;
import com.lara.dashboard.repository.CurriculumTopicRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/curriculum")
@RequiredArgsConstructor
public class CurriculumUploadController {

    private final CurriculumTopicRepository topicRepository;
    private final ChildCurriculumAssignmentRepository assignmentRepository;
    private final ChildRepository childRepository;

    private static final String UPLOAD_DIR = "uploads/curriculum";

    /**
     * Upload a curriculum PDF file.
     * The file is saved and its path returned for the Python engine to extract.
     * Optionally associates extracted topics with a child.
     */
    @PostMapping("/upload")
    public ResponseEntity<?> uploadCurriculum(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "childId", required = false) Long childId) {
        
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "No file uploaded"));
        }

        String originalName = file.getOriginalFilename();
        if (originalName == null || !originalName.toLowerCase().endsWith(".pdf")) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only PDF files are accepted"));
        }

        try {
            // Ensure upload directory exists
            Path uploadPath = Paths.get(UPLOAD_DIR);
            Files.createDirectories(uploadPath);

            // Save file with unique name
            String safeName = System.currentTimeMillis() + "_" + originalName.replaceAll("[^a-zA-Z0-9._-]", "_");
            Path filePath = uploadPath.resolve(safeName);
            file.transferTo(filePath.toFile());

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("status", "uploaded");
            response.put("filename", safeName);
            response.put("originalName", originalName);
            response.put("path", filePath.toString());
            response.put("message", "Curriculum uploaded. Use the extraction endpoint to process it.");

            if (childId != null) {
                response.put("childId", childId);
            }

            return ResponseEntity.ok(response);

        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(
                Map.of("message", "Failed to save file: " + e.getMessage())
            );
        }
    }

    /**
     * Create custom curriculum topics from extracted PDF content.
     * Called after the Python engine processes the PDF.
     */
    @PostMapping("/create-topics")
    public ResponseEntity<?> createTopicsFromExtraction(@RequestBody Map<String, Object> request) {
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> topics = (List<Map<String, Object>>) request.get("topics");
        Long childId = request.get("childId") != null ? Long.valueOf(request.get("childId").toString()) : null;

        if (topics == null || topics.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "No topics provided"));
        }

        List<Map<String, Object>> created = new ArrayList<>();

        for (Map<String, Object> topicData : topics) {
            String name = (String) topicData.get("name");
            String area = (String) topicData.getOrDefault("area", "Custom");
            String description = (String) topicData.getOrDefault("description", "");

            if (name == null || name.isBlank()) continue;

            // Check if topic already exists
            CurriculumTopic topic = topicRepository.findByName(name).orElse(null);
            if (topic == null) {
                topic = CurriculumTopic.builder()
                        .name(name)
                        .area(area)
                        .description(description != null && description.length() > 200 ? description.substring(0, 200) : description)
                        .difficultyMin(1)
                        .difficultyMax(5)
                        .isActive(true)
                        .build();
                topic = topicRepository.save(topic);
            }

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("topicId", topic.getId());
            result.put("name", topic.getName());
            result.put("area", topic.getArea());
            result.put("status", "created");

            // Assign to child if specified
            if (childId != null) {
                if (!assignmentRepository.existsByChildIdAndTopicId(childId, topic.getId())) {
                    Child child = childRepository.findById(childId).orElse(null);
                    if (child != null) {
                        ChildCurriculumAssignment assignment = ChildCurriculumAssignment.builder()
                                .child(child)
                                .topic(topic)
                                .status(CurriculumAssignmentStatus.NOT_STARTED)
                                .currentDifficulty(topic.getDifficultyMin())
                                .notes("Auto-assigned from uploaded curriculum")
                                .build();
                        assignmentRepository.save(assignment);
                        result.put("assigned", true);
                        result.put("assignmentId", assignment.getId());
                    }
                } else {
                    result.put("assigned", false);
                    result.put("note", "Already assigned to child");
                }
            }

            created.add(result);
        }

        return ResponseEntity.ok(Map.of(
            "status", "success",
            "topicsCreated", created.size(),
            "topics", created
        ));
    }

    /**
     * List uploaded curriculum files.
     */
    @GetMapping("/uploads")
    public ResponseEntity<?> listUploads() {
        Path uploadPath = Paths.get(UPLOAD_DIR);
        if (!Files.exists(uploadPath)) {
            return ResponseEntity.ok(Map.of("files", List.of()));
        }

        try {
            List<Map<String, Object>> files = new ArrayList<>();
            Files.list(uploadPath)
                .filter(p -> p.toString().toLowerCase().endsWith(".pdf"))
                .forEach(p -> {
                    Map<String, Object> info = new LinkedHashMap<>();
                    info.put("filename", p.getFileName().toString());
                    info.put("path", p.toString());
                    try {
                        info.put("sizeBytes", Files.size(p));
                    } catch (IOException e) {
                        info.put("sizeBytes", 0);
                    }
                    files.add(info);
                });
            return ResponseEntity.ok(Map.of("files", files));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(
                Map.of("message", "Failed to list uploads: " + e.getMessage())
            );
        }
    }
}
