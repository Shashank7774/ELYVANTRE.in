
package com.ecommerce.backend.wishlist;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;
import com.ecommerce.backend.wishlist.dto.WishlistResponse;

@Service
public class WishlistService {

    private final WishlistRepository wishlistRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public WishlistService(
            WishlistRepository wishlistRepository,
            UserRepository userRepository,
            ProductRepository productRepository) {
        this.wishlistRepository = wishlistRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    private User getUser(String email) {
        return userRepository.findByEmail(
                email.trim().toLowerCase()).orElseThrow(
                        () -> new IllegalArgumentException(
                                "User account not found."));
    }

    private WishlistResponse toResponse(Product product) {
        return new WishlistResponse(
                product.getId(),
                product.getSlug(),
                product.getName(),
                product.getBrand(),
                product.getCategory(),
                product.getPrice(),
                product.getOriginalPrice(),
                product.getRating(),
                product.getReviews(),
                product.getImageUrl(),
                product.getBadge(),
                product.getStock());
    }

    @Transactional(readOnly = true)
    public List<WishlistResponse> getWishlist(String email) {
        User user = getUser(email);

        return wishlistRepository
                .findWishlistByUserId(user.getId())
                .stream()
                .map(item -> toResponse(item.getProduct()))
                .toList();
    }

    @Transactional
    public WishlistResponse addProduct(
            String email,
            Long productId) {
        User user = getUser(email);

        Product product = productRepository
                .findById(productId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Product not found."));

        boolean alreadyExists = wishlistRepository.existsByUserIdAndProductId(
                user.getId(),
                productId);

        if (!alreadyExists) {
            wishlistRepository.save(
                    new WishlistItem(user, product));
        }

        return toResponse(product);
    }

    @Transactional
    public void removeProduct(
            String email,
            Long productId) {
        User user = getUser(email);

        wishlistRepository.deleteByUserIdAndProductId(
                user.getId(),
                productId);
    }

    @Transactional
    public List<WishlistResponse> mergeWishlist(
            String email,
            List<Long> productIds) {
        User user = getUser(email);

        if (productIds == null || productIds.isEmpty()) {
            return getWishlist(email);
        }

        for (Long productId : productIds.stream()
                .filter(id -> id != null && id > 0)
                .distinct()
                .toList()) {

            if (!wishlistRepository.existsByUserIdAndProductId(
                    user.getId(),
                    productId)) {
                productRepository.findById(productId)
                        .ifPresent(product -> wishlistRepository.save(
                                new WishlistItem(user, product)));
            }
        }

        return getWishlist(email);
    }
}
