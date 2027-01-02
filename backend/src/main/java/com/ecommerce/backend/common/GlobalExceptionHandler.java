package com.ecommerce.backend.common;

import java.time.OffsetDateTime;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;

import com.ecommerce.backend.order.InsufficientStockException;
import com.ecommerce.backend.upload.FileUploadException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // ==========================================
    // Validation Error
    // ==========================================

    @ExceptionHandler(
            MethodArgumentNotValidException.class
    )
    public ResponseEntity<ErrorResponse>
    handleValidationException(
            MethodArgumentNotValidException exception
    ) {

        String message =
                exception
                        .getBindingResult()
                        .getFieldErrors()
                        .stream()
                        .map(error ->
                                error.getField()
                                        + ": "
                                        + error.getDefaultMessage()
                        )
                        .collect(
                                Collectors.joining(", ")
                        );

        ErrorResponse response =
                new ErrorResponse(
                        HttpStatus.BAD_REQUEST.value(),
                        message,
                        OffsetDateTime.now()
                );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(response);
    }

    // ==========================================
    // Insufficient Stock
    // ==========================================

    @ExceptionHandler(
            InsufficientStockException.class
    )
    public ResponseEntity<StockErrorResponse>
    handleInsufficientStock(
            InsufficientStockException exception
    ) {

        StockErrorResponse response =
                new StockErrorResponse(
                        HttpStatus.CONFLICT.value(),
                        "INSUFFICIENT_STOCK",
                        exception.getMessage(),
                        exception.getProductId(),
                        exception.getProductName(),
                        exception.getRequestedQuantity(),
                        exception.getAvailableQuantity(),
                        OffsetDateTime.now()
                );

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(response);
    }

    // ==========================================
    // Illegal Argument
    // ==========================================

    @ExceptionHandler(
            IllegalArgumentException.class
    )
    public ResponseEntity<ErrorResponse>
    handleIllegalArgumentException(
            IllegalArgumentException exception
    ) {

        ErrorResponse response =
                new ErrorResponse(
                        HttpStatus.BAD_REQUEST.value(),
                        exception.getMessage(),
                        OffsetDateTime.now()
                );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(response);
    }

    // ==========================================
    // Optimistic Locking
    // ==========================================

    @ExceptionHandler(
            ObjectOptimisticLockingFailureException.class
    )
    public ResponseEntity<ErrorResponse>
    handleOptimisticLockingException(
            ObjectOptimisticLockingFailureException exception
    ) {

        ErrorResponse response =
                new ErrorResponse(
                        HttpStatus.CONFLICT.value(),
                        "The product stock changed while your order was being processed. Please refresh your cart and try again.",
                        OffsetDateTime.now()
                );

        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(response);
    }

    // ==========================================
    // Spring Security Authentication Error
    // ==========================================

    @ExceptionHandler(org.springframework.security.core.AuthenticationException.class)
    public ResponseEntity<ErrorResponse>
    handleAuthenticationException(
            org.springframework.security.core.AuthenticationException exception
    ) {
        return ResponseEntity
                .status(HttpStatus.UNAUTHORIZED)
                .body(new ErrorResponse(
                        HttpStatus.UNAUTHORIZED.value(),
                        "Invalid email or password.",
                        OffsetDateTime.now()
                ));
    }

    // ==========================================
    // ResponseStatusException (preserve exact status & message)
    // ==========================================

    @ExceptionHandler(org.springframework.web.server.ResponseStatusException.class)
    public ResponseEntity<ErrorResponse>
    handleResponseStatusException(
            org.springframework.web.server.ResponseStatusException exception
    ) {
        int status = exception.getStatusCode().value();
        String message = exception.getReason() != null
                ? exception.getReason()
                : "Request could not be completed.";
        return ResponseEntity
                .status(status)
                .body(new ErrorResponse(
                        status,
                        message,
                        OffsetDateTime.now()
                ));
    }

    // ==========================================
    // File Upload & Multipart Errors
    // ==========================================

    @ExceptionHandler(FileUploadException.class)
    public ResponseEntity<ErrorResponse>
    handleFileUploadException(
            FileUploadException exception
    ) {
        log.error("File upload error: {}", exception.getMessage(), exception);
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponse(
                        HttpStatus.BAD_REQUEST.value(),
                        exception.getMessage() != null
                                ? exception.getMessage()
                                : "Unable to upload image.",
                        OffsetDateTime.now()
                ));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse>
    handleMaxUploadSizeExceeded(
            MaxUploadSizeExceededException exception
    ) {
        return ResponseEntity
                .status(HttpStatus.PAYLOAD_TOO_LARGE)
                .body(new ErrorResponse(
                        HttpStatus.PAYLOAD_TOO_LARGE.value(),
                        "Image file is too large. Maximum allowed size is 5 MB.",
                        OffsetDateTime.now()
                ));
    }

    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<ErrorResponse>
    handleMissingPart(
            MissingServletRequestPartException exception
    ) {
        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(new ErrorResponse(
                        HttpStatus.BAD_REQUEST.value(),
                        "Required upload field is missing: " + exception.getRequestPartName(),
                        OffsetDateTime.now()
                ));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse>
    handleDataIntegrityViolation(
            DataIntegrityViolationException exception
    ) {
        log.error("Database constraint violation: {}", exception.getMostSpecificCause().getMessage(), exception);
        String msg = exception.getMostSpecificCause() != null
                && exception.getMostSpecificCause().getMessage() != null
                && exception.getMostSpecificCause().getMessage().toLowerCase().contains("duplicate")
                ? "A record with the same unique value (such as slug or SKU) already exists."
                : "Database rejected the request due to a constraint error. Please check your field values.";
        return ResponseEntity
                .status(HttpStatus.CONFLICT)
                .body(new ErrorResponse(
                        HttpStatus.CONFLICT.value(),
                        msg,
                        OffsetDateTime.now()
                ));
    }

    // ==========================================
    // Generic Error
    // ==========================================

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse>
    handleGenericException(
            Exception exception
    ) {
        log.error("Unhandled server exception", exception);

        ErrorResponse response =
                new ErrorResponse(
                        HttpStatus.INTERNAL_SERVER_ERROR.value(),
                        "An unexpected error occurred. Please try again.",
                        OffsetDateTime.now()
                );

        return ResponseEntity
                .status(
                        HttpStatus.INTERNAL_SERVER_ERROR
                )
                .body(response);
    }

    // ==========================================
    // Standard Error Response
    // ==========================================

    public record ErrorResponse(
            int status,
            String message,
            OffsetDateTime timestamp
    ) {}

    // ==========================================
    // Stock Error Response
    // ==========================================

    public record StockErrorResponse(
            int status,
            String code,
            String message,
            Long productId,
            String productName,
            int requestedQuantity,
            int availableQuantity,
            OffsetDateTime timestamp
    ) {}
}