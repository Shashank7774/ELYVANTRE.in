
package com.ecommerce.backend.wishlist;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.ecommerce.backend.wishlist.dto.WishlistResponse;

@RestController
@RequestMapping("/api/wishlist")
public class WishlistController {

    private final WishlistService wishlistService;

    public WishlistController(
            WishlistService wishlistService) {
        this.wishlistService = wishlistService;
    }

    @GetMapping
    public ResponseEntity<List<WishlistResponse>> getWishlist(
            Authentication authentication) {
        return ResponseEntity.ok(
                wishlistService.getWishlist(
                        authentication.getName()));
    }

    @PostMapping("/{productId}")
    public ResponseEntity<WishlistResponse> addProduct(
            @PathVariable Long productId,
            Authentication authentication) {
        return ResponseEntity.ok(
                wishlistService.addProduct(
                        authentication.getName(),
                        productId));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<Void> removeProduct(
            @PathVariable Long productId,
            Authentication authentication) {
        wishlistService.removeProduct(
                authentication.getName(),
                productId);

        return ResponseEntity.noContent().build();
    }

    @PostMapping("/merge")
    public ResponseEntity<List<WishlistResponse>> mergeWishlist(
            @RequestBody(required = false) List<Long> productIds,
            Authentication authentication) {
        return ResponseEntity.ok(
                wishlistService.mergeWishlist(
                        authentication.getName(),
                        productIds));
    }
}
