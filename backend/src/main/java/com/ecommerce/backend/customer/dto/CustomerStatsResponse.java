
package com.ecommerce.backend.customer.dto;

public class CustomerStatsResponse {

    private long totalCustomers;
    private long newCustomers;
    private long returningCustomers;

    public CustomerStatsResponse(
            long totalCustomers,
            long newCustomers,
            long returningCustomers) {
        this.totalCustomers = totalCustomers;
        this.newCustomers = newCustomers;
        this.returningCustomers = returningCustomers;
    }

    public long getTotalCustomers() {
        return totalCustomers;
    }

    public long getNewCustomers() {
        return newCustomers;
    }

    public long getReturningCustomers() {
        return returningCustomers;
    }
}
