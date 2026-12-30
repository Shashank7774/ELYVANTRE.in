package com.ecommerce.backend.address;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.address.dto.AddressRequest;
import com.ecommerce.backend.address.dto.AddressResponse;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;

class AddressServiceTest {

    @Test
    void firstAddressAutomaticallyBecomesDefault() {
        AddressRepository addressRepo = mock(AddressRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        AddressService service = new AddressService(addressRepo, userRepo);

        User user = new User();
        user.setEmail("buyer@elyvantre.com");

        when(userRepo.findByEmail("buyer@elyvantre.com")).thenReturn(Optional.of(user));
        when(addressRepo.countByUserId(any())).thenReturn(0L);
        when(addressRepo.findByUserIdOrderByIsDefaultDescUpdatedAtDesc(any())).thenReturn(List.of());
        when(addressRepo.save(any(Address.class))).thenAnswer(inv -> inv.getArgument(0));

        AddressRequest req = new AddressRequest(
                "Home",
                "Riya Sharma",
                "9876543210",
                "42 MG Road",
                "Lucknow",
                "Uttar Pradesh",
                "226001",
                false
        );

        AddressResponse saved = service.createAddress("buyer@elyvantre.com", req);
        assertTrue(saved.isDefault());
        assertEquals("Lucknow", saved.city());
    }

    @Test
    void enforcesMaximumAddressLimit() {
        AddressRepository addressRepo = mock(AddressRepository.class);
        UserRepository userRepo = mock(UserRepository.class);
        AddressService service = new AddressService(addressRepo, userRepo);

        User user = new User();
        user.setEmail("buyer@elyvantre.com");

        when(userRepo.findByEmail("buyer@elyvantre.com")).thenReturn(Optional.of(user));
        when(addressRepo.countByUserId(any())).thenReturn(10L);

        AddressRequest req = new AddressRequest(
                "Office",
                "Riya Sharma",
                "9876543210",
                "10 Cyber Park",
                "Noida",
                "Uttar Pradesh",
                "201301",
                false
        );

        assertThrows(
                ResponseStatusException.class,
                () -> service.createAddress("buyer@elyvantre.com", req)
        );
    }
}
