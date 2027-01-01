package com.ecommerce.backend.newsletter;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
public class NewsletterController {

    public record SubscribeRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 255)
            String email
    ) {}

    private final NewsletterSubscriberRepository repository;

    public NewsletterController(NewsletterSubscriberRepository repository) {
        this.repository = repository;
    }

    @PostMapping("/api/newsletter/subscribe")
    public ResponseEntity<Map<String, String>> subscribe(
            @Valid @RequestBody SubscribeRequest request
    ) {
        String email = request.email().trim().toLowerCase();
        var existing = repository.findByEmail(email).orElse(null);
        if (existing != null) {
            if (!existing.isActive()) {
                existing.setActive(true);
                repository.save(existing);
                return ResponseEntity.ok(Map.of(
                        "message", "Welcome back! You're subscribed to ELYVANTRE updates."
                ));
            }
            return ResponseEntity.ok(Map.of(
                    "message", "You're already on the list for new drops and offers."
            ));
        }

        repository.save(new NewsletterSubscriber(email));
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Thank you for subscribing! Watch your inbox for new arrivals and offers."
        ));
    }

    @GetMapping("/api/admin/newsletter")
    public List<NewsletterSubscriber> listSubscribers() {
        return repository.findAllByOrderBySubscribedAtDesc();
    }

    @GetMapping("/api/admin/newsletter/export-csv")
    public ResponseEntity<byte[]> exportCsv() {
        List<NewsletterSubscriber> rows = repository.findAllByOrderBySubscribedAtDesc();
        StringBuilder sb = new StringBuilder();
        sb.append("email,active,subscribedAt\n");
        for (NewsletterSubscriber row : rows) {
            sb.append(row.getEmail().replace(",", ""))
              .append(',')
              .append(row.isActive())
              .append(',')
              .append(row.getSubscribedAt())
              .append('\n');
        }
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"elyvantre-subscribers.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(sb.toString().getBytes(StandardCharsets.UTF_8));
    }

    @DeleteMapping("/api/admin/newsletter/{id}")
    public ResponseEntity<Void> deleteSubscriber(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Subscriber not found.");
        }
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
