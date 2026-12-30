package com.ecommerce.backend.cart;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.cart.dto.CartItemRequest;
import com.ecommerce.backend.cart.dto.CartItemResponse;
import com.ecommerce.backend.product.Product;
import com.ecommerce.backend.product.ProductRepository;
import com.ecommerce.backend.product.variant.ProductVariant;
import com.ecommerce.backend.product.variant.ProductVariantRepository;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;

@Service
public class CartService {

    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final ProductVariantRepository variantRepository;
    private final UserRepository userRepository;

    public CartService(
            CartItemRepository cartItemRepository,
            ProductRepository productRepository,
            ProductVariantRepository variantRepository,
            UserRepository userRepository
    ) {
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.variantRepository = variantRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<CartItemResponse> getCart(String email) {
        User user = findUser(email);
        return cartItemRepository
                .findByUserIdOrderByUpdatedAtDesc(user.getId())
                .stream()
                .filter(item -> item.getProduct() != null && item.getProduct().isActive())
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public List<CartItemResponse> upsertItem(String email, CartItemRequest request) {
        User user = findUser(email);
        mergeSingleItem(user, request);
        return getCart(email);
    }

    @Transactional
    public List<CartItemResponse> mergeCart(String email, List<CartItemRequest> requests) {
        User user = findUser(email);
        if (requests != null) {
            for (CartItemRequest request : requests) {
                if (request == null || request.productId() == null || request.quantity() == null || request.quantity() < 1) {
                    continue;
                }
                try {
                    mergeSingleItem(user, request);
                } catch (ResponseStatusException ignored) {
                    // Skip invalid/out-of-stock guest items gracefully during merge.
                }
            }
        }
        return getCart(email);
    }

    @Transactional
    public List<CartItemResponse> updateQuantity(String email, String cartKey, int quantity) {
        User user = findUser(email);
        CartItem existing = cartItemRepository
                .findByUserIdAndCartKey(user.getId(), cartKey)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Cart item not found."
                ));

        if (quantity <= 0) {
            cartItemRepository.delete(existing);
            return getCart(email);
        }

        int maxStock = resolveAvailableStock(existing.getProduct(), existing.getVariant());
        if (maxStock <= 0) {
            cartItemRepository.delete(existing);
            return getCart(email);
        }

        existing.setQuantity(Math.min(quantity, maxStock));
        cartItemRepository.save(existing);
        return getCart(email);
    }

    @Transactional
    public List<CartItemResponse> removeItem(String email, String cartKey) {
        User user = findUser(email);
        cartItemRepository.deleteByUserIdAndCartKey(user.getId(), cartKey);
        return getCart(email);
    }

    @Transactional
    public void clearCart(String email) {
        User user = findUser(email);
        cartItemRepository.deleteByUserId(user.getId());
    }

    private void mergeSingleItem(User user, CartItemRequest request) {
        Product product = productRepository
                .findById(request.productId())
                .filter(Product::isActive)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Product not found."
                ));

        ProductVariant variant = null;
        if (request.variantId() != null) {
            variant = variantRepository
                    .findByIdAndProductId(request.variantId(), product.getId())
                    .filter(v -> Boolean.TRUE.equals(v.getActive()))
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND,
                            "Selected variant not found."
                    ));
        }

        int availableStock = resolveAvailableStock(product, variant);
        if (availableStock <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This selection is currently out of stock."
            );
        }

        String cartKey = product.getId() + ":" + (variant != null ? variant.getId() : "default");
        CartItem item = cartItemRepository
                .findByUserIdAndCartKey(user.getId(), cartKey)
                .orElse(null);

        if (item == null) {
            item = new CartItem();
            item.setUser(user);
            item.setProduct(product);
            item.setVariant(variant);
            item.setCartKey(cartKey);
            item.setQuantity(Math.min(request.quantity(), availableStock));
        } else {
            int combined = Math.min(item.getQuantity() + request.quantity(), availableStock);
            item.setQuantity(combined);
        }
        cartItemRepository.save(item);
    }

    private int resolveAvailableStock(Product product, ProductVariant variant) {
        if (variant != null) {
            return variant.getStock() == null ? 0 : Math.max(0, variant.getStock());
        }
        return product.getStock() == null ? 0 : Math.max(0, product.getStock());
    }

    private User findUser(String email) {
        return userRepository
                .findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found."
                ));
    }

    private CartItemResponse toResponse(CartItem item) {
        Product p = item.getProduct();
        ProductVariant v = item.getVariant();
        return new CartItemResponse(
                item.getCartKey(),
                p.getId(),
                p.getSlug(),
                p.getName(),
                p.getBrand(),
                p.getCategory(),
                p.getGender(),
                p.getAgeGroup(),
                p.getSubcategory(),
                p.getPrice(),
                p.getOriginalPrice(),
                p.getRating(),
                p.getReviews(),
                p.getImageUrl(),
                p.getBadge(),
                p.getStock(),
                v != null ? v.getId() : null,
                v != null ? v.getSku() : null,
                v != null ? v.getSize() : null,
                v != null ? v.getColor() : null,
                v != null ? v.getStock() : null,
                v != null ? v.getPriceOverride() : null,
                v != null ? v.getActive() : null,
                item.getQuantity()
        );
    }
}
