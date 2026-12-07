package com.apartment.backend.account.security;

import com.apartment.backend.account.entity.Account;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

@Service
public class AuthTokenService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private final byte[] secretBytes;
    private final long expirationSeconds;

    public AuthTokenService(
            @Value("${app.auth.secret:bluemoon-apartment-management-auth-secret-2026}") String secret,
            @Value("${app.auth.expiration-seconds:86400}") long expirationSeconds
    ) {
        this.secretBytes = secret.getBytes(StandardCharsets.UTF_8);
        this.expirationSeconds = expirationSeconds;
    }

    public String createToken(Account account) {
        String normalizedRole = RoleConstants.normalize(account.getRole());
        long expiresAt = Instant.now().getEpochSecond() + expirationSeconds;
        String encodedUsername = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(account.getUsername().getBytes(StandardCharsets.UTF_8));
        String payload = account.getId() + "|" + normalizedRole + "|" + expiresAt + "|" + encodedUsername;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        String signature = sign(encodedPayload);
        return encodedPayload + "." + signature;
    }

    public Optional<AuthPrincipal> parseToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            return Optional.empty();
        }
        String encodedPayload = parts[0];
        String providedSig = parts[1];
        String expectedSig = sign(encodedPayload);
        if (!MessageDigest.isEqual(
                providedSig.getBytes(StandardCharsets.UTF_8),
                expectedSig.getBytes(StandardCharsets.UTF_8))) {
            return Optional.empty();
        }

        try {
            String payload = new String(Base64.getUrlDecoder().decode(encodedPayload), StandardCharsets.UTF_8);
            String[] fields = payload.split("\\|", -1);
            if (fields.length != 4) {
                return Optional.empty();
            }
            Long userId = Long.parseLong(fields[0]);
            String role = RoleConstants.normalize(fields[1]);
            long expiresAt = Long.parseLong(fields[2]);
            if (Instant.now().getEpochSecond() > expiresAt) {
                return Optional.empty();
            }
            String username = new String(Base64.getUrlDecoder().decode(fields[3]), StandardCharsets.UTF_8);
            return Optional.of(new AuthPrincipal(userId, username, role));
        } catch (IllegalArgumentException ex) {
            return Optional.empty();
        }
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            byte[] rawHmac = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(rawHmac);
        } catch (Exception ex) {
            throw new IllegalStateException("Unable to sign auth token", ex);
        }
    }
}
