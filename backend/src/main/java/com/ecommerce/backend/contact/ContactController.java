package com.ecommerce.backend.contact;

import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
public class ContactController {

    public record CreateContactRequest(
            @NotBlank(message = "Name is required")
            @Size(max = 150)
            String name,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 255)
            String email,

            @Size(max = 20)
            String phone,

            @NotBlank(message = "Subject is required")
            @Size(max = 200)
            String subject,

            @Size(max = 80)
            String orderNumber,

            @NotBlank(message = "Message is required")
            @Size(min = 10, max = 3000, message = "Message must be between 10 and 3000 characters")
            String message
    ) {}

    private final ContactMessageRepository repository;

    public ContactController(ContactMessageRepository repository) {
        this.repository = repository;
    }

    @PostMapping("/api/contact")
    public ResponseEntity<Map<String, String>> submitMessage(
            @Valid @RequestBody CreateContactRequest request
    ) {
        ContactMessage msg = new ContactMessage();
        msg.setName(request.name().trim());
        msg.setEmail(request.email().trim().toLowerCase());
        msg.setPhone(blankToNull(request.phone()));
        msg.setSubject(request.subject().trim());
        msg.setOrderNumber(blankToNull(request.orderNumber()));
        msg.setMessage(request.message().trim());
        msg.setStatus(ContactStatus.NEW);

        repository.save(msg);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Thanks for reaching out! Our team will respond within 24 hours."
        ));
    }

    @GetMapping("/api/admin/contact-messages")
    public List<ContactMessage> listMessages(
            @RequestParam(required = false) ContactStatus status
    ) {
        return status == null
                ? repository.findAllByOrderByCreatedAtDesc()
                : repository.findByStatusOrderByCreatedAtDesc(status);
    }

    @PatchMapping("/api/admin/contact-messages/{id}/status")
    public ContactMessage updateStatus(
            @PathVariable Long id,
            @RequestParam ContactStatus status
    ) {
        ContactMessage existing = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Message not found."));
        existing.setStatus(status);
        return repository.save(existing);
    }

    @DeleteMapping("/api/admin/contact-messages/{id}")
    public ResponseEntity<Void> deleteMessage(@PathVariable Long id) {
        if (!repository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Message not found.");
        }
        repository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
