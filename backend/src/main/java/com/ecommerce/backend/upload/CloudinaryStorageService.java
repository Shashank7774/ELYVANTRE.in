package com.ecommerce.backend.upload;

import java.io.ByteArrayOutputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Signed Cloudinary image uploader implemented using Java 17 HttpClient
 * (zero external SDK dependencies). Falls back gracefully to local disk
 * storage when CLOUDINARY_* environment variables are not configured.
 */
@Service
public class CloudinaryStorageService {

    private static final Logger log = LoggerFactory.getLogger(CloudinaryStorageService.class);
    private static final Pattern SECURE_URL_PATTERN =
            Pattern.compile("\"secure_url\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern PUBLIC_ID_PATTERN =
            Pattern.compile("\"public_id\"\\s*:\\s*\"([^\"]+)\"");

    private final HttpClient httpClient;
    private final String cloudName;
    private final String apiKey;
    private final String apiSecret;

    public CloudinaryStorageService(
            @Value("${app.cloudinary.cloud-name:}") String cloudName,
            @Value("${app.cloudinary.api-key:}") String apiKey,
            @Value("${app.cloudinary.api-secret:}") String apiSecret
    ) {
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
        this.cloudName = clean(cloudName);
        this.apiKey = clean(apiKey);
        this.apiSecret = clean(apiSecret);
    }

    public boolean isConfigured() {
        return !cloudName.isBlank() && !apiKey.isBlank() && !apiSecret.isBlank();
    }

    public ProductImageUploadResponse upload(MultipartFile file, String folder) {
        if (!isConfigured()) {
            throw new FileUploadException("Cloudinary is not configured.");
        }

        String safeFolder = (folder == null || folder.isBlank())
                ? "elyvantre/products"
                : folder.trim();
        long timestamp = Instant.now().getEpochSecond();
        String stringToSign = "folder=" + safeFolder + "&timestamp=" + timestamp + apiSecret;
        String signature = sha1Hex(stringToSign);

        String boundary = "----ElyvantreBoundary" + UUID.randomUUID().toString().replace("-", "");
        String rawName = file.getOriginalFilename() == null || file.getOriginalFilename().isBlank()
                ? UUID.randomUUID() + ".jpg"
                : file.getOriginalFilename();
        String fileName = rawName.replaceAll("[\\r\\n\"\\\\]", "_");
        String contentType = file.getContentType() == null || file.getContentType().isBlank()
                ? "image/jpeg"
                : file.getContentType();

        try {
            ByteArrayOutputStream body = new ByteArrayOutputStream();
            addTextField(body, boundary, "api_key", apiKey);
            addTextField(body, boundary, "timestamp", String.valueOf(timestamp));
            addTextField(body, boundary, "folder", safeFolder);
            addTextField(body, boundary, "signature", signature);
            addFileField(body, boundary, "file", fileName, contentType, file.getBytes());
            body.write(("--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));

            String uploadUrl = "https://api.cloudinary.com/v1_1/" + cloudName + "/image/upload";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(uploadUrl))
                    .timeout(Duration.ofSeconds(30))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body.toByteArray()))
                    .build();

            HttpResponse<String> response =
                    httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Cloudinary upload failed ({}): {}", response.statusCode(), response.body());
                throw new FileUploadException(
                        "Cloud image upload failed (HTTP " + response.statusCode()
                                + "). Please verify CLOUDINARY_* env vars on Render.");
            }

            String json = response.body();
            Matcher urlMatcher = SECURE_URL_PATTERN.matcher(json);
            if (!urlMatcher.find()) {
                throw new FileUploadException("Cloudinary response missing image URL.");
            }
            String secureUrl = urlMatcher.group(1).replace("\\/", "/");

            Matcher idMatcher = PUBLIC_ID_PATTERN.matcher(json);
            String publicId = idMatcher.find()
                    ? idMatcher.group(1).replace("\\/", "/")
                    : fileName;

            return new ProductImageUploadResponse(secureUrl, publicId);
        } catch (FileUploadException ex) {
            throw ex;
        } catch (Exception ex) {
            log.error("Unexpected Cloudinary upload error", ex);
            throw new FileUploadException("Unable to upload image to cloud storage.", ex);
        }
    }

    private void addTextField(ByteArrayOutputStream out, String boundary, String name, String value)
            throws Exception {
        String part = "--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"" + name + "\"\r\n\r\n"
                + value + "\r\n";
        out.write(part.getBytes(StandardCharsets.UTF_8));
    }

    private void addFileField(
            ByteArrayOutputStream out,
            String boundary,
            String name,
            String fileName,
            String contentType,
            byte[] bytes
    ) throws Exception {
        String header = "--" + boundary + "\r\n"
                + "Content-Disposition: form-data; name=\"" + name + "\"; filename=\"" + fileName + "\"\r\n"
                + "Content-Type: " + contentType + "\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.UTF_8));
        out.write(bytes);
        out.write("\r\n".getBytes(StandardCharsets.UTF_8));
    }

    private String sha1Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-1");
            return HexFormat.of().formatHex(md.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign Cloudinary request", ex);
        }
    }

    private String clean(String s) {
        if (s == null) return "";
        String t = s.trim();
        if ((t.startsWith("\"") && t.endsWith("\"")) || (t.startsWith("'") && t.endsWith("'"))) {
            t = t.substring(1, t.length() - 1).trim();
        }
        return t;
    }
}
