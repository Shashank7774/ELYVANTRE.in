package com.ecommerce.backend.address;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.ecommerce.backend.address.dto.AddressRequest;
import com.ecommerce.backend.address.dto.AddressResponse;
import com.ecommerce.backend.user.User;
import com.ecommerce.backend.user.UserRepository;

@Service
public class AddressService {

    private static final int MAX_ADDRESSES_PER_USER = 10;

    private final AddressRepository addressRepository;
    private final UserRepository userRepository;

    public AddressService(
            AddressRepository addressRepository,
            UserRepository userRepository
    ) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> listAddresses(String email) {
        User user = findUser(email);
        return addressRepository
                .findByUserIdOrderByIsDefaultDescUpdatedAtDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AddressResponse createAddress(String email, AddressRequest request) {
        User user = findUser(email);
        long existingCount = addressRepository.countByUserId(user.getId());
        if (existingCount >= MAX_ADDRESSES_PER_USER) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "You can save up to " + MAX_ADDRESSES_PER_USER + " addresses."
            );
        }

        boolean shouldBeDefault = existingCount == 0 || Boolean.TRUE.equals(request.isDefault());
        if (shouldBeDefault) {
            clearDefaultFlag(user.getId());
        }

        Address address = new Address();
        address.setUser(user);
        applyRequest(address, request);
        address.setDefault(shouldBeDefault);

        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public AddressResponse updateAddress(String email, Long id, AddressRequest request) {
        User user = findUser(email);
        Address address = addressRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Address not found."
                ));

        if (Boolean.TRUE.equals(request.isDefault())) {
            clearDefaultFlag(user.getId());
            address.setDefault(true);
        }

        applyRequest(address, request);
        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public AddressResponse setDefaultAddress(String email, Long id) {
        User user = findUser(email);
        Address address = addressRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Address not found."
                ));

        clearDefaultFlag(user.getId());
        address.setDefault(true);
        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public void deleteAddress(String email, Long id) {
        User user = findUser(email);
        Address address = addressRepository
                .findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Address not found."
                ));

        boolean wasDefault = address.isDefault();
        addressRepository.delete(address);
        addressRepository.flush();

        if (wasDefault) {
            List<Address> remaining = addressRepository
                    .findByUserIdOrderByIsDefaultDescUpdatedAtDesc(user.getId());
            if (!remaining.isEmpty()) {
                remaining.get(0).setDefault(true);
                addressRepository.save(remaining.get(0));
            }
        }
    }

    private void clearDefaultFlag(Long userId) {
        List<Address> addresses = addressRepository
                .findByUserIdOrderByIsDefaultDescUpdatedAtDesc(userId);
        for (Address existing : addresses) {
            if (existing.isDefault()) {
                existing.setDefault(false);
                addressRepository.save(existing);
            }
        }
    }

    private void applyRequest(Address address, AddressRequest request) {
        String label = (request.label() == null || request.label().isBlank())
                ? "Home"
                : request.label().trim();
        address.setLabel(label);
        address.setRecipientName(request.recipientName().trim());
        address.setPhone(request.phone().trim());
        address.setAddressLine(request.addressLine().trim());
        address.setCity(request.city().trim());
        address.setState(request.state().trim());
        address.setPincode(request.pincode().trim());
    }

    private User findUser(String email) {
        return userRepository
                .findByEmail(email.trim().toLowerCase())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Authenticated user not found."
                ));
    }

    private AddressResponse toResponse(Address a) {
        return new AddressResponse(
                a.getId(),
                a.getLabel(),
                a.getRecipientName(),
                a.getPhone(),
                a.getAddressLine(),
                a.getCity(),
                a.getState(),
                a.getPincode(),
                a.isDefault(),
                a.getUpdatedAt()
        );
    }
}
