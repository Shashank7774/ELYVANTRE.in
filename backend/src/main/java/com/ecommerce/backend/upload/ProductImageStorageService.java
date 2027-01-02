
package com.ecommerce.backend.upload;

import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Iterator;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageReadParam;
import javax.imageio.ImageReader;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageInputStream;
import javax.imageio.stream.ImageOutputStream;

import com.luciad.imageio.webp.WebPWriteParam;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProductImageStorageService {

        private static final Logger log = LoggerFactory.getLogger(ProductImageStorageService.class);

        private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");

        private static final int MAX_WIDTH = 1600;
        private static final int MAX_HEIGHT = 1600;

        // Protect against extremely large/decompression-bomb images.
        private static final long MAX_PIXELS = 40_000_000L;

        private static final float WEBP_QUALITY = 0.82f;

        private final Path uploadDirectory;
        private final long maxFileSize;
        private CloudinaryStorageService cloudinaryStorageService;

        @Autowired(required = false)
        public void setCloudinaryStorageService(CloudinaryStorageService cloudinaryStorageService) {
                this.cloudinaryStorageService = cloudinaryStorageService;
        }

        public ProductImageStorageService(
                        @Value("${app.upload.product-image-dir}") String uploadDirectory,

                        @Value("${app.upload.max-product-image-size}") long maxFileSize) {

                this.uploadDirectory = Paths.get(uploadDirectory)
                                .toAbsolutePath()
                                .normalize();

                this.maxFileSize = maxFileSize;

                try {
                        Files.createDirectories(this.uploadDirectory);
                } catch (IOException exception) {
                        throw new FileUploadException(
                                        "Unable to initialize product image storage.",
                                        exception);
                }
        }

        // =====================================================
        // STORE AND OPTIMIZE IMAGE
        // =====================================================

        public ProductImageUploadResponse store(MultipartFile file) {
                return store(file, "elyvantre/products");
        }

        public ProductImageUploadResponse store(MultipartFile file, String cloudFolder) {

                validateFile(file);

                if (cloudinaryStorageService != null && cloudinaryStorageService.isConfigured()) {
                        return cloudinaryStorageService.upload(file, cloudFolder);
                }

                String originalFileName = StringUtils.cleanPath(
                                file.getOriginalFilename() == null
                                                ? ""
                                                : file.getOriginalFilename());

                String extension = getExtension(originalFileName);
                String safeExt = (extension != null && ALLOWED_EXTENSIONS.contains(extension))
                                ? extension
                                : "jpg";

                String generatedFileName = UUID.randomUUID() + ".webp";

                Path targetPath = uploadDirectory
                                .resolve(generatedFileName)
                                .normalize();

                if (!targetPath.startsWith(uploadDirectory)) {
                        throw new FileUploadException("Invalid file path.");
                }

                Path tempPath = uploadDirectory.resolve(
                                UUID.randomUUID() + ".tmp");

                try {
                        BufferedImage originalImage = readImage(file);
                        BufferedImage optimizedImage = resizeImage(originalImage);
                        writeWebP(optimizedImage, tempPath);

                        // Move only after successful conversion.
                        Files.move(
                                        tempPath,
                                        targetPath,
                                        StandardCopyOption.REPLACE_EXISTING);

                } catch (IOException | RuntimeException | LinkageError exception) {
                        // Graceful fallback: save original image bytes directly if WebP native codec fails
                        // (e.g., on low-memory or minimal Linux containers).
                        deleteQuietly(tempPath);
                        log.warn("WebP optimization failed ({}); falling back to direct .{} save.",
                                        exception.getMessage(), safeExt);

                        generatedFileName = UUID.randomUUID() + "." + safeExt;
                        targetPath = uploadDirectory.resolve(generatedFileName).normalize();
                        try (InputStream in = file.getInputStream()) {
                                Files.copy(in, targetPath, StandardCopyOption.REPLACE_EXISTING);
                        } catch (IOException copyEx) {
                                throw new FileUploadException(
                                                "Unable to store product image: " + copyEx.getMessage(),
                                                copyEx);
                        }
                }

                String imageUrl = "/uploads/products/" + generatedFileName;

                return new ProductImageUploadResponse(
                                imageUrl,
                                generatedFileName);
        }

        // =====================================================
        // READ AND VALIDATE ACTUAL IMAGE CONTENT
        // =====================================================

        private BufferedImage readImage(MultipartFile file)
                        throws IOException {

                try (InputStream input = file.getInputStream();
                                ImageInputStream imageInput = ImageIO.createImageInputStream(input)) {

                        if (imageInput == null) {
                                throw new FileUploadException(
                                                "Invalid image file.");
                        }

                        Iterator<ImageReader> readers = ImageIO.getImageReaders(imageInput);

                        if (!readers.hasNext()) {
                                throw new FileUploadException(
                                                "Unsupported or invalid image content.");
                        }

                        ImageReader reader = readers.next();

                        try {
                                reader.setInput(imageInput, true, true);

                                String format = reader.getFormatName()
                                                .toLowerCase(Locale.ROOT);

                                if (!Set.of("jpeg", "jpg", "png", "webp")
                                                .contains(format)) {
                                        throw new FileUploadException(
                                                        "Only JPG, PNG and WEBP images are allowed.");
                                }

                                int width = reader.getWidth(0);
                                int height = reader.getHeight(0);

                                if (width <= 0 || height <= 0
                                                || (long) width * height > MAX_PIXELS) {
                                        throw new FileUploadException(
                                                        "Image dimensions are too large.");
                                }

                                ImageReadParam readParam = reader.getDefaultReadParam();

                                BufferedImage image = reader.read(0, readParam);

                                if (image == null) {
                                        throw new FileUploadException(
                                                        "Unable to decode image.");
                                }

                                return image;

                        } finally {
                                reader.dispose();
                        }
                }
        }

        // =====================================================
        // RESIZE IMAGE
        // =====================================================

        private BufferedImage resizeImage(BufferedImage original) {

                int originalWidth = original.getWidth();
                int originalHeight = original.getHeight();

                double scale = Math.min(
                                1.0,
                                Math.min(
                                                (double) MAX_WIDTH / originalWidth,
                                                (double) MAX_HEIGHT / originalHeight));

                int newWidth = Math.max(
                                1, (int) Math.round(originalWidth * scale));

                int newHeight = Math.max(
                                1, (int) Math.round(originalHeight * scale));

                // Preserve transparency when converting PNG images.
                int imageType = original.getColorModel().hasAlpha()
                                ? BufferedImage.TYPE_INT_ARGB
                                : BufferedImage.TYPE_INT_RGB;

                BufferedImage resized = new BufferedImage(
                                newWidth,
                                newHeight,
                                imageType);

                Graphics2D graphics = resized.createGraphics();

                try {
                        graphics.setRenderingHint(
                                        RenderingHints.KEY_INTERPOLATION,
                                        RenderingHints.VALUE_INTERPOLATION_BICUBIC);

                        graphics.setRenderingHint(
                                        RenderingHints.KEY_RENDERING,
                                        RenderingHints.VALUE_RENDER_QUALITY);

                        graphics.setRenderingHint(
                                        RenderingHints.KEY_ANTIALIASING,
                                        RenderingHints.VALUE_ANTIALIAS_ON);

                        graphics.drawImage(
                                        original,
                                        0,
                                        0,
                                        newWidth,
                                        newHeight,
                                        null);

                } finally {
                        graphics.dispose();
                }

                return resized;
        }

        // =====================================================
        // WEBP COMPRESSION
        // =====================================================

        private void writeWebP(
                        BufferedImage image,
                        Path outputPath) throws IOException {

                Iterator<ImageWriter> writers = ImageIO.getImageWritersByMIMEType("image/webp");

                if (!writers.hasNext()) {
                        throw new IOException(
                                        "WebP encoder is not available.");
                }

                ImageWriter writer = writers.next();

                try (ImageOutputStream output = ImageIO.createImageOutputStream(
                                Files.newOutputStream(outputPath))) {

                        if (output == null) {
                                throw new IOException(
                                                "Unable to create image output stream.");
                        }

                        WebPWriteParam parameters = new WebPWriteParam(writer.getLocale());

                        parameters.setCompressionMode(
                                        ImageWriteParam.MODE_EXPLICIT);

                        parameters.setCompressionType(
                                        parameters.getCompressionTypes()[WebPWriteParam.LOSSY_COMPRESSION]);

                        parameters.setCompressionQuality(WEBP_QUALITY);

                        writer.setOutput(output);

                        writer.write(
                                        null,
                                        new IIOImage(image, null, null),
                                        parameters);

                        output.flush();

                } finally {
                        writer.dispose();
                }
        }

        // =====================================================
        // DELETE IMAGE
        // =====================================================

        public void deleteByImageUrl(String imageUrl) {

                if (imageUrl == null || imageUrl.isBlank()) {
                        return;
                }

                String prefix = "/uploads/products/";

                if (!imageUrl.startsWith(prefix)) {
                        return;
                }

                String fileName = imageUrl.substring(prefix.length()).trim();

                if (fileName.isBlank()
                                || fileName.contains("/")
                                || fileName.contains("\\")
                                || fileName.contains("..")) {

                        throw new FileUploadException(
                                        "Invalid image path.");
                }

                String extension = getExtension(fileName);

                if (extension == null
                                || !ALLOWED_EXTENSIONS.contains(extension)) {

                        throw new FileUploadException(
                                        "Invalid image file.");
                }

                Path imagePath = uploadDirectory
                                .resolve(fileName)
                                .normalize();

                if (!imagePath.startsWith(uploadDirectory)) {
                        throw new FileUploadException(
                                        "Invalid image path.");
                }

                try {
                        Files.deleteIfExists(imagePath);
                } catch (IOException exception) {
                        throw new FileUploadException(
                                        "Unable to delete product image.",
                                        exception);
                }
        }

        // =====================================================
        // VALIDATE UPLOAD
        // =====================================================

        private void validateFile(MultipartFile file) {

                if (file == null || file.isEmpty()) {
                        throw new FileUploadException(
                                        "Product image is required.");
                }

                if (file.getSize() > maxFileSize) {
                        throw new FileUploadException(
                                        "Product image must not exceed 5 MB.");
                }

                String originalFileName = file.getOriginalFilename();

                String extension = getExtension(originalFileName);

                if (extension == null
                                || !ALLOWED_EXTENSIONS.contains(extension)) {

                        throw new FileUploadException(
                                        "Only JPG, JPEG, PNG and WEBP extensions are allowed.");
                }
        }

        // =====================================================
        // FILE EXTENSION
        // =====================================================

        private String getExtension(String fileName) {

                if (fileName == null || fileName.isBlank()) {
                        return null;
                }

                int lastDot = fileName.lastIndexOf('.');

                if (lastDot < 0 || lastDot == fileName.length() - 1) {
                        return null;
                }

                return fileName.substring(lastDot + 1)
                                .toLowerCase(Locale.ROOT);
        }

        // =====================================================
        // CLEANUP TEMPORARY FILE
        // =====================================================

        private void deleteQuietly(Path path) {

                try {
                        Files.deleteIfExists(path);
                } catch (IOException ignored) {
                        // Do not hide the original processing exception.
                }
        }
}
