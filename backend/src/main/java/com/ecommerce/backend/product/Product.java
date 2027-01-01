
package com.ecommerce.backend.product;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

@Entity
@Table(name = "products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 150)
    private String slug;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 150)
    private String brand;

    @Column(nullable = false, length = 50)
    private String category;

    // Fashion audience metadata. Nullable to preserve existing products.
    @Column(name = "gender", length = 30)
    private String gender;

    @Column(name = "age_group", length = 30)
    private String ageGroup;

    @Column(name = "subcategory", length = 80)
    private String subcategory;

    // Rich garment metadata (nullable for backward compatibility).
    @Column(name = "description", length = 2000)
    private String description;

    @Column(name = "fabric", length = 200)
    private String fabric;

    @Column(name = "fit", length = 100)
    private String fit;

    @Column(name = "wash_care", length = 300)
    private String washCare;

    @Column(name = "occasion", length = 120)
    private String occasion;

    @Column(name = "model_info", length = 200)
    private String modelInfo;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal price;

    @Column(name = "original_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal originalPrice;

    @Column(nullable = false, precision = 3, scale = 2)
    private BigDecimal rating;

    @Column(nullable = false)
    private Integer reviews;

    // Legacy main image field.
    // Retained for backward compatibility.
    @Column(name = "image_url", nullable = false, length = 500)
    private String imageUrl;

    @Column(length = 100)
    private String badge;

    @Column(nullable = false)
    private Integer stock;

    // Soft-delete flag: inactive products stay in the database for order history.
    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    @Version
    @Column(nullable = false)
    private Long version;

    // One product can have multiple images.
    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @OrderBy("displayOrder ASC, id ASC")
    private List<ProductImage> images = new ArrayList<>();

    public Product() {
    }

    public Product(
            String slug,
            String name,
            String brand,
            String category,
            BigDecimal price,
            BigDecimal originalPrice,
            BigDecimal rating,
            Integer reviews,
            String imageUrl,
            String badge,
            Integer stock) {
        this.slug = slug;
        this.name = name;
        this.brand = brand;
        this.category = category;
        this.price = price;
        this.originalPrice = originalPrice;
        this.rating = rating;
        this.reviews = reviews;
        this.imageUrl = imageUrl;
        this.badge = badge;
        this.stock = stock;
    }

    public Long getId() {
        return id;
    }

    public String getSlug() {
        return slug;
    }

    public void setSlug(String slug) {
        this.slug = slug;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getBrand() {
        return brand;
    }

    public void setBrand(String brand) {
        this.brand = brand;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public String getAgeGroup() { return ageGroup; }
    public void setAgeGroup(String ageGroup) { this.ageGroup = ageGroup; }

    public String getSubcategory() { return subcategory; }
    public void setSubcategory(String subcategory) { this.subcategory = subcategory; }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public BigDecimal getOriginalPrice() {
        return originalPrice;
    }

    public void setOriginalPrice(BigDecimal originalPrice) {
        this.originalPrice = originalPrice;
    }

    public BigDecimal getRating() {
        return rating;
    }

    public void setRating(BigDecimal rating) {
        this.rating = rating;
    }

    public Integer getReviews() {
        return reviews;
    }

    public void setReviews(Integer reviews) {
        this.reviews = reviews;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getBadge() {
        return badge;
    }

    public void setBadge(String badge) {
        this.badge = badge;
    }

    public Integer getStock() {
        return stock;
    }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getFabric() { return fabric; }
    public void setFabric(String fabric) { this.fabric = fabric; }
    public String getFit() { return fit; }
    public void setFit(String fit) { this.fit = fit; }
    public String getWashCare() { return washCare; }
    public void setWashCare(String washCare) { this.washCare = washCare; }
    public String getOccasion() { return occasion; }
    public void setOccasion(String occasion) { this.occasion = occasion; }
    public String getModelInfo() { return modelInfo; }
    public void setModelInfo(String modelInfo) { this.modelInfo = modelInfo; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public Long getVersion() {
        return version;
    }

    public List<ProductImage> getImages() {
        return images;
    }

    // Maintain both sides of the relationship.
    public void addImage(ProductImage image) {
        if (image == null) {
            throw new IllegalArgumentException(
                    "Product image cannot be null.");
        }

        images.add(image);
        image.setProduct(this);
    }

    public void removeImage(ProductImage image) {
        if (image != null && images.remove(image)) {
            image.setProduct(null);
        }
    }
}
