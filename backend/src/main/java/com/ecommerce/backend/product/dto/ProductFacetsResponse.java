package com.ecommerce.backend.product.dto;

import java.util.List;

public record ProductFacetsResponse(
        List<SubcategoryFacet> subcategories,
        List<String> sizes,
        List<String> colors,
        List<String> brands,
        List<String> fits
) {
    public record SubcategoryFacet(String name, long count) {
    }
}
