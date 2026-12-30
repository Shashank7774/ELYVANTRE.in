package com.ecommerce.backend.admin;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;

@RestController
@RequestMapping("/api/admin/products")
public class AdminCsvController {

    private final ProductRepository productRepository;

    public AdminCsvController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @GetMapping("/export-csv")
    public ResponseEntity<byte[]> exportProductsCsv() {
        List<Product> products = productRepository.findAll();
        StringBuilder sb = new StringBuilder();
        sb.append("slug,name,brand,category,gender,ageGroup,subcategory,price,originalPrice,stock,badge,imageUrl,active\n");
        for (Product p : products) {
            sb.append(csv(p.getSlug())).append(',')
              .append(csv(p.getName())).append(',')
              .append(csv(p.getBrand())).append(',')
              .append(csv(p.getCategory())).append(',')
              .append(csv(p.getGender())).append(',')
              .append(csv(p.getAgeGroup())).append(',')
              .append(csv(p.getSubcategory())).append(',')
              .append(p.getPrice() == null ? "0" : p.getPrice().toPlainString()).append(',')
              .append(p.getOriginalPrice() == null ? "0" : p.getOriginalPrice().toPlainString()).append(',')
              .append(p.getStock() == null ? "0" : p.getStock()).append(',')
              .append(csv(p.getBadge())).append(',')
              .append(csv(p.getImageUrl())).append(',')
              .append(p.isActive())
              .append('\n');
        }
        byte[] bytes = sb.toString().getBytes(StandardCharsets.UTF_8);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"elyvantre-products.csv\"")
                .contentType(MediaType.parseMediaType("text/csv; charset=UTF-8"))
                .body(bytes);
    }

    @PostMapping(value = "/import-csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> importProductsCsv(
            @RequestParam("file") MultipartFile file
    ) {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "message", "CSV file is required.",
                    "created", 0,
                    "updated", 0,
                    "errors", List.of("Uploaded file was empty.")
            ));
        }

        int created = 0;
        int updated = 0;
        List<String> errors = new ArrayList<>();

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            String headerLine = reader.readLine();
            if (headerLine == null) {
                return ResponseEntity.badRequest().body(Map.of(
                        "message", "CSV file has no header row.",
                        "created", 0,
                        "updated", 0,
                        "errors", List.of("Header row missing.")
                ));
            }

            String line;
            int rowNum = 1;
            while ((line = reader.readLine()) != null) {
                rowNum++;
                if (line.isBlank()) continue;
                try {
                    List<String> cols = parseCsvLine(line);
                    if (cols.size() < 10) {
                        errors.add("Row " + rowNum + ": expected at least 10 columns.");
                        continue;
                    }
                    String slug = cols.get(0).trim();
                    String name = cols.get(1).trim();
                    String brand = cols.get(2).trim();
                    String category = cols.get(3).trim();
                    if (slug.isEmpty() || name.isEmpty() || brand.isEmpty() || category.isEmpty()) {
                        errors.add("Row " + rowNum + ": slug, name, brand, and category are required.");
                        continue;
                    }

                    String gender = cols.get(4).trim();
                    String ageGroup = cols.get(5).trim();
                    String subcategory = cols.get(6).trim();
                    BigDecimal price = new BigDecimal(cols.get(7).trim());
                    BigDecimal originalPrice = new BigDecimal(cols.get(8).trim());
                    int stock = Integer.parseInt(cols.get(9).trim());
                    String badge = cols.size() > 10 ? cols.get(10).trim() : "";
                    String imageUrl = cols.size() > 11 ? cols.get(11).trim() : "";
                    boolean active = cols.size() <= 12 || cols.get(12).trim().isEmpty()
                            || Boolean.parseBoolean(cols.get(12).trim());

                    Product existing = productRepository.findBySlug(slug).orElse(null);
                    if (existing != null) {
                        existing.setName(name);
                        existing.setBrand(brand);
                        existing.setCategory(category);
                        existing.setGender(blankToNull(gender));
                        existing.setAgeGroup(blankToNull(ageGroup));
                        existing.setSubcategory(blankToNull(subcategory));
                        existing.setPrice(price);
                        existing.setOriginalPrice(originalPrice);
                        existing.setStock(Math.max(0, stock));
                        existing.setBadge(blankToNull(badge));
                        if (!imageUrl.isEmpty()) existing.setImageUrl(imageUrl);
                        existing.setActive(active);
                        productRepository.save(existing);
                        updated++;
                    } else {
                        Product createdProduct = new Product(
                                slug,
                                name,
                                brand,
                                category,
                                price,
                                originalPrice,
                                BigDecimal.ZERO,
                                0,
                                imageUrl.isEmpty() ? "/images/placeholder.png" : imageUrl,
                                blankToNull(badge),
                                Math.max(0, stock)
                        );
                        createdProduct.setGender(blankToNull(gender));
                        createdProduct.setAgeGroup(blankToNull(ageGroup));
                        createdProduct.setSubcategory(blankToNull(subcategory));
                        createdProduct.setActive(active);
                        productRepository.save(createdProduct);
                        created++;
                    }
                } catch (Exception ex) {
                    errors.add("Row " + rowNum + ": " + ex.getMessage());
                }
            }
        } catch (Exception ex) {
            return ResponseEntity.internalServerError().body(Map.of(
                    "message", "Failed to read CSV file: " + ex.getMessage(),
                    "created", created,
                    "updated", updated,
                    "errors", errors
            ));
        }

        return ResponseEntity.ok(Map.of(
                "message", "CSV import completed.",
                "created", created,
                "updated", updated,
                "errors", errors
        ));
    }

    private String csv(String value) {
        if (value == null) return "";
        String escaped = value.replace("\"", "\"\"");
        if (escaped.contains(",") || escaped.contains("\"") || escaped.contains("\n")) {
            return "\"" + escaped + "\"";
        }
        return escaped;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private List<String> parseCsvLine(String line) {
        List<String> fields = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (ch == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (ch == ',' && !inQuotes) {
                fields.add(current.toString());
                current.setLength(0);
            } else {
                current.append(ch);
            }
        }
        fields.add(current.toString());
        return fields;
    }
}
