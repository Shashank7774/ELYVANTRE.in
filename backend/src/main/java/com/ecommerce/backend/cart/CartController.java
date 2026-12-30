package com.ecommerce.backend.cart;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ecommerce.backend.cart.dto.CartItemRequest;
import com.ecommerce.backend.cart.dto.CartItemResponse;
import com.ecommerce.backend.cart.dto.UpdateCartItemRequest;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public List<CartItemResponse> getCart(Authentication authentication) {
        return cartService.getCart(authentication.getName());
    }

    @PostMapping("/items")
    public List<CartItemResponse> addOrIncrementItem(
            @Valid @RequestBody CartItemRequest request,
            Authentication authentication
    ) {
        return cartService.upsertItem(authentication.getName(), request);
    }

    @PostMapping("/merge")
    public List<CartItemResponse> mergeGuestCart(
            @RequestBody List<CartItemRequest> requests,
            Authentication authentication
    ) {
        return cartService.mergeCart(authentication.getName(), requests);
    }

    @PatchMapping("/items/{cartKey}")
    public List<CartItemResponse> updateQuantity(
            @PathVariable String cartKey,
            @Valid @RequestBody UpdateCartItemRequest request,
            Authentication authentication
    ) {
        return cartService.updateQuantity(authentication.getName(), cartKey, request.quantity());
    }

    @DeleteMapping("/items/{cartKey}")
    public List<CartItemResponse> removeItem(
            @PathVariable String cartKey,
            Authentication authentication
    ) {
        return cartService.removeItem(authentication.getName(), cartKey);
    }

    @DeleteMapping
    public ResponseEntity<Void> clearCart(Authentication authentication) {
        cartService.clearCart(authentication.getName());
        return ResponseEntity.noContent().build();
    }
}
