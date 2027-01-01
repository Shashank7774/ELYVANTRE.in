package com.ecommerce.backend.qa;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@RestController
public class ProductQuestionController {

    public record AskQuestionRequest(
            @NotNull Long productId,
            @NotBlank @Size(max = 100) String askerName,
            @Email @Size(max = 255) String askerEmail,
            @NotBlank @Size(min = 6, max = 600) String question
    ) {}

    public record AnswerQuestionRequest(
            @NotBlank @Size(max = 1200) String answer,
            Boolean published
    ) {}

    public record PublicQuestionResponse(
            Long id,
            String askerName,
            String question,
            String answer,
            OffsetDateTime answeredAt,
            OffsetDateTime createdAt
    ) {}

    private final ProductQuestionRepository questionRepository;
    private final ProductRepository productRepository;

    public ProductQuestionController(
            ProductQuestionRepository questionRepository,
            ProductRepository productRepository
    ) {
        this.questionRepository = questionRepository;
        this.productRepository = productRepository;
    }

    @GetMapping("/api/questions/product/{productId}")
    public List<PublicQuestionResponse> listPublicQuestions(@PathVariable Long productId) {
        return questionRepository.findByProductIdAndPublishedTrueOrderByCreatedAtDesc(productId)
                .stream()
                .map(q -> new PublicQuestionResponse(
                        q.getId(),
                        q.getAskerName(),
                        q.getQuestion(),
                        q.getAnswer(),
                        q.getAnsweredAt(),
                        q.getCreatedAt()
                ))
                .toList();
    }

    @PostMapping("/api/questions")
    public ResponseEntity<Map<String, String>> askQuestion(
            @Valid @RequestBody AskQuestionRequest request
    ) {
        Product product = productRepository.findById(request.productId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Product not found."));

        ProductQuestion q = new ProductQuestion();
        q.setProductId(product.getId());
        q.setProductName(product.getName());
        q.setAskerName(request.askerName().trim());
        q.setAskerEmail(request.askerEmail() == null || request.askerEmail().isBlank()
                ? null
                : request.askerEmail().trim().toLowerCase());
        q.setQuestion(request.question().trim());
        q.setPublished(false);
        questionRepository.save(q);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Question submitted! Our team will answer it shortly."));
    }

    @GetMapping("/api/admin/questions")
    public List<ProductQuestion> listAllQuestions() {
        return questionRepository.findAllByOrderByPublishedAscCreatedAtDesc();
    }

    @PutMapping("/api/admin/questions/{id}/answer")
    public ProductQuestion answerQuestion(
            @PathVariable Long id,
            @Valid @RequestBody AnswerQuestionRequest request,
            Authentication authentication
    ) {
        ProductQuestion q = questionRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found."));
        q.setAnswer(request.answer().trim());
        q.setAnsweredBy(authentication != null ? authentication.getName() : "Admin");
        q.setAnsweredAt(OffsetDateTime.now());
        q.setPublished(request.published() == null || request.published());
        return questionRepository.save(q);
    }

    @DeleteMapping("/api/admin/questions/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteQuestion(@PathVariable Long id) {
        if (!questionRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Question not found.");
        }
        questionRepository.deleteById(id);
    }
}
